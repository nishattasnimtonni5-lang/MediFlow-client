import { NextRequest, NextResponse } from "next/server";
import { ObjectId, type Filter } from "mongodb";
import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";
import { getMediFlowDb } from "@/lib/mongodb";

interface DoctorRecord {
  _id: ObjectId;
  doctorId: string;
  email: string;
  userId: string;
  profileImage?: string;
  isVerified: boolean;
  isClaimed: boolean;
}

interface DoctorSignupBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  doctorId?: unknown;
  image?: unknown;
}

interface UserRecord {
  _id: ObjectId | string;
  email?: string;
  role?: string;
}

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function toUserIds(userId: string): Array<ObjectId | string> {
  return OBJECT_ID_PATTERN.test(userId) ? [userId, new ObjectId(userId)] : [userId];
}

export async function POST(request: NextRequest) {
  let body: DoctorSignupBody;

  try {
    body = (await request.json()) as DoctorSignupBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const normalizedEmail =
    typeof body.email === "string" ? normalizeEmail(body.email) : "";
  const password = typeof body.password === "string" ? body.password : "";
  const doctorId =
    typeof body.doctorId === "string" ? body.doctorId.trim() : "";
  const imageUrl =
    typeof body.image === "string" && body.image.trim().length > 0
      ? body.image.trim()
      : undefined;

  if (!name || !normalizedEmail || !password || !doctorId) {
    return NextResponse.json(
      { error: "Name, email, password, and Doctor ID are required." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  const db = await getMediFlowDb();
  const doctorsCollection = db.collection<DoctorRecord>("doctors");
  const usersCollection = db.collection<UserRecord>("user");
  const accountsCollection = db.collection("account");
  const sessionsCollection = db.collection("session");

  // Doctor ID must match exactly; the stored email is normalized before an
  // exact comparison so casing/whitespace differences cannot bypass or block it.
  const doctorIdentityFilter: Filter<DoctorRecord> = {
    doctorId,
    $expr: {
      $eq: [{ $toLower: { $trim: { input: "$email" } } }, normalizedEmail],
    },
  };

  const existingDoctor = await doctorsCollection.findOne(doctorIdentityFilter);

  if (!existingDoctor) {
    return NextResponse.json(
      {
        error:
          "Invalid Doctor ID or email. No matching doctor record was found.",
      },
      { status: 400 }
    );
  }

  if (existingDoctor.isVerified !== true) {
    return NextResponse.json(
      {
        error:
          "This doctor profile is not verified yet. Please contact administration.",
      },
      { status: 403 }
    );
  }

  if (existingDoctor.isClaimed !== false) {
    return NextResponse.json(
      { error: "This Doctor ID has already been claimed." },
      { status: 409 }
    );
  }

  const existingUser = await usersCollection.findOne({ email: normalizedEmail });
  if (existingUser) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  // Atomically reserve the doctor record before creating the auth user so two
  // concurrent signups can never claim the same Doctor ID.
  const pendingUserId = `pending:${crypto.randomUUID()}`;
  const claimedDoctor = await doctorsCollection.findOneAndUpdate(
    {
      ...doctorIdentityFilter,
      _id: existingDoctor._id,
      isVerified: true,
      isClaimed: false,
    },
    {
      $set: {
        isClaimed: true,
        userId: pendingUserId,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!claimedDoctor) {
    return NextResponse.json(
      {
        error:
          "This Doctor ID has already been claimed or a signup is already in progress.",
      },
      { status: 409 }
    );
  }

  const releaseClaimLock = async () => {
    await doctorsCollection.updateOne(
      { _id: claimedDoctor._id, userId: pendingUserId },
      {
        $set: {
          isClaimed: false,
          userId: "",
          updatedAt: new Date(),
        },
      }
    );
  };

  let createdUserId: string | undefined;

  try {
    await ensureMediFlowMongoConnection();
    const signUpResponse = await auth.api.signUpEmail({
      body: {
        name,
        email: normalizedEmail,
        password,
        ...(imageUrl ? { image: imageUrl } : {}),
      },
      headers: request.headers,
      asResponse: true,
    });

    const signUpPayload = (await signUpResponse.json().catch(() => null)) as {
      token?: string | null;
      user?: { id?: string; [key: string]: unknown };
      message?: string;
    } | null;

    if (!signUpResponse.ok || !signUpPayload?.user?.id) {
      await releaseClaimLock();
      return NextResponse.json(
        {
          error:
            signUpPayload?.message ||
            "Unable to create doctor account with these details.",
        },
        { status: signUpResponse.status || 400 }
      );
    }

    createdUserId = signUpPayload.user.id;
    const createdUserIds = toUserIds(createdUserId);

    const roleUpdateResult = await usersCollection.updateOne(
      { _id: { $in: createdUserIds } },
      {
        $set: {
          role: "doctor",
          updatedAt: new Date(),
        },
      }
    );

    if (roleUpdateResult.matchedCount !== 1) {
      throw new Error("Failed to assign the doctor role to the new account");
    }

    const finalizeResult = await doctorsCollection.updateOne(
      { _id: claimedDoctor._id, userId: pendingUserId },
      {
        $set: {
          userId: createdUserId,
          isClaimed: true,
          ...(imageUrl && !claimedDoctor.profileImage
            ? { profileImage: imageUrl }
            : {}),
          updatedAt: new Date(),
        },
      }
    );

    if (finalizeResult.matchedCount !== 1) {
      throw new Error("Failed to finalize doctor claim record");
    }

    const response = NextResponse.json(
      {
        ...signUpPayload,
        user: {
          ...signUpPayload.user,
          role: "doctor",
        },
      },
      { status: 200 }
    );

    const setCookies =
      typeof signUpResponse.headers.getSetCookie === "function"
        ? signUpResponse.headers.getSetCookie()
        : [];
    for (const cookie of setCookies) {
      response.headers.append("set-cookie", cookie);
    }

    return response;
  } catch (error) {
    console.error("Doctor signup error:", error);

    if (createdUserId) {
      try {
        const createdUserIds = toUserIds(createdUserId);
        await Promise.all([
          sessionsCollection.deleteMany({
            userId: { $in: createdUserIds },
          }),
          accountsCollection.deleteMany({
            userId: { $in: createdUserIds },
          }),
          usersCollection.deleteOne({ _id: { $in: createdUserIds } }),
        ]);
      } catch (cleanupError) {
        console.error("Failed to rollback Better Auth doctor user:", cleanupError);
      }
    }

    await releaseClaimLock().catch((lockError) => {
      console.error("Failed to release doctor claim lock:", lockError);
    });

    const status =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof (error as { statusCode?: unknown }).statusCode === "number"
        ? (error as { statusCode: number }).statusCode
        : 500;
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Doctor signup failed. Please try again.";

    return NextResponse.json({ error: message }, { status });
  }
}
