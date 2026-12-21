import { randomUUID } from "node:crypto";
import {
  ObjectId,
  type ClientSession,
  type Db,
  type Filter,
} from "mongodb";

const LOCK_COLLECTION = "slotlocks";
const LOCK_TTL_MS = 60_000;
const LOCK_RENEW_INTERVAL_MS = 20_000;
const LOCK_RETRY_ATTEMPTS = 200;
const LOCK_RETRY_DELAY_MS = 25;

export const ACTIVE_APPOINTMENT_STATUSES = [
  "AwaitingPayment",
  "Pending",
  "Confirmed",
  "In-Progress",
] as const;

export class RouteError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "RouteError";
    this.statusCode = statusCode;
  }
}

export class BookingConflictError extends RouteError {
  constructor(message: string) {
    super(409, message);
    this.name = "BookingConflictError";
  }
}

interface SlotLockDocument {
  _id: ObjectId;
  doctor: ObjectId;
  date: string;
  owner: string;
  expiresAt: Date;
}

interface AcquiredSlotLock {
  _id: ObjectId;
  doctor: ObjectId;
  date: string;
  owner: string;
  stopHeartbeat: () => void;
}

interface AppointmentConflictDocument {
  _id: ObjectId;
  doctor: ObjectId;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
}

interface SlotConflictDocument {
  _id: ObjectId;
  doctor: ObjectId;
  date: string;
  startTime: string;
  endTime: string;
}

let lockIndexesPromise: Promise<unknown> | null = null;

const ensureLockIndexes = (db: Db): Promise<unknown> => {
  if (!lockIndexesPromise) {
    const locks = db.collection<SlotLockDocument>(LOCK_COLLECTION);
    lockIndexesPromise = Promise.all([
      locks.createIndex({ doctor: 1, date: 1 }, { unique: true }),
      locks.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((error: unknown) => {
      lockIndexesPromise = null;
      throw error;
    });
  }

  return lockIndexesPromise;
};

const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
};

const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

const startLockHeartbeat = (
  db: Db,
  lockId: ObjectId,
  owner: string,
): (() => void) => {
  const locks = db.collection<SlotLockDocument>(LOCK_COLLECTION);
  const timer = setInterval(() => {
    void locks
      .updateOne(
        { _id: lockId, owner },
        { $set: { expiresAt: new Date(Date.now() + LOCK_TTL_MS) } },
      )
      .catch((error: unknown) => {
        console.error("Failed to renew slot lock:", error);
      });
  }, LOCK_RENEW_INTERVAL_MS);

  timer.unref?.();
  return () => clearInterval(timer);
};

const acquireSlotLock = async (
  db: Db,
  doctor: ObjectId,
  date: string,
): Promise<AcquiredSlotLock> => {
  await ensureLockIndexes(db);
  const locks = db.collection<SlotLockDocument>(LOCK_COLLECTION);
  const owner = randomUUID();

  for (let attempt = 0; attempt < LOCK_RETRY_ATTEMPTS; attempt++) {
    const now = new Date();

    try {
      const lock = await locks.findOneAndUpdate(
        {
          doctor,
          date,
          expiresAt: { $lte: now },
        },
        {
          $set: {
            doctor,
            date,
            owner,
            expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
          },
        },
        {
          upsert: true,
          returnDocument: "after",
        },
      );

      if (lock) {
        return {
          _id: lock._id,
          doctor,
          date,
          owner,
          stopHeartbeat: startLockHeartbeat(db, lock._id, owner),
        };
      }
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
    }

    if (attempt < LOCK_RETRY_ATTEMPTS - 1) {
      await sleep(LOCK_RETRY_DELAY_MS);
    }
  }

  throw new BookingConflictError(
    "Another slot operation is in progress for this doctor and date. Please try again.",
  );
};

const releaseSlotLock = async (
  db: Db,
  lock: AcquiredSlotLock,
): Promise<void> => {
  lock.stopHeartbeat();
  await db.collection<SlotLockDocument>(LOCK_COLLECTION).deleteOne({
    _id: lock._id,
    doctor: lock.doctor,
    date: lock.date,
    owner: lock.owner,
  });
};

export const withSlotLocks = async <T>(
  db: Db,
  doctor: ObjectId,
  dates: string[],
  operation: () => Promise<T>,
): Promise<T> => {
  const orderedDates = [...new Set(dates)].sort();
  const locks: AcquiredSlotLock[] = [];

  try {
    for (const date of orderedDates) {
      locks.push(await acquireSlotLock(db, doctor, date));
    }
    return await operation();
  } finally {
    for (const lock of [...locks].reverse()) {
      try {
        await releaseSlotLock(db, lock);
      } catch (error) {
        console.error("Failed to release slot lock:", error);
      }
    }
  }
};

export const findOverlappingActiveAppointment = async (
  db: Db,
  options: {
    doctor: ObjectId;
    date: string;
    startTime: string;
    endTime: string;
    excludeAppointmentId?: ObjectId;
    session?: ClientSession;
  },
): Promise<{ _id: ObjectId; status: string } | null> => {
  const filter: Filter<AppointmentConflictDocument> = {
    doctor: options.doctor,
    date: options.date,
    status: { $in: [...ACTIVE_APPOINTMENT_STATUSES] },
    startTime: { $lt: options.endTime },
    endTime: { $gt: options.startTime },
    ...(options.excludeAppointmentId
      ? { _id: { $ne: options.excludeAppointmentId } }
      : {}),
  };

  return db
    .collection<AppointmentConflictDocument>("appointments")
    .findOne(filter, {
      projection: { _id: 1, status: 1 },
      ...(options.session ? { session: options.session } : {}),
    });
};

export const findOverlappingSlot = async (
  db: Db,
  options: {
    doctor: ObjectId;
    date: string;
    startTime: string;
    endTime: string;
    session?: ClientSession;
  },
): Promise<{
  _id: ObjectId;
  startTime: string;
  endTime: string;
} | null> => {
  const filter: Filter<SlotConflictDocument> = {
    doctor: options.doctor,
    date: options.date,
    startTime: { $lt: options.endTime },
    endTime: { $gt: options.startTime },
  };

  return db
    .collection<SlotConflictDocument>("slots")
    .findOne(filter, {
      projection: { _id: 1, startTime: 1, endTime: 1 },
      ...(options.session ? { session: options.session } : {}),
    });
};
