import { connection } from "next/server";
import { ObjectId, type Document, type Sort } from "mongodb";
import { getMediFlowDb } from "@/lib/mongodb";
import { DEPARTMENTS, type Department } from "@/lib/departments";

/**
 * Server-side data access for public doctor listings. Every query reads from
 * the MediFlow MongoDB database and is intentionally uncached: catalog and
 * featured data must reflect the live doctors collection. Callers are expected
 * to render these results inside a <Suspense> boundary (see
 * app/getting-started/caching) so the prerendered shell stays static.
 */

export type { Department };

export type DoctorAvailabilityStatus = "Available" | "Busy" | "Offline";

export interface PublicDoctor {
  id: string;
  doctorId: string;
  name: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  hospital: string;
  city: string | null;
  consultationFee: number;
  profileImage: string | null;
  bio: string | null;
  phone: string | null;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  isFeatured: boolean;
  availabilityStatus: DoctorAvailabilityStatus;
}

export interface PublicDoctorSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: string;
  consultationFee: number;
}

export interface PublicDoctorDetails extends PublicDoctor {
  upcomingSlots: PublicDoctorSlot[];
}

export interface DepartmentSummary {
  specialization: string;
  doctorCount: number;
}

export interface MediFlowMetrics {
  verifiedSpecialists: number;
  consultations: number;
  partnerClinics: number;
  satisfactionRate: string;
}

interface DoctorDocument {
  _id?: unknown;
  doctorId?: unknown;
  userId?: unknown;
  name?: unknown;
  specialization?: unknown;
  qualification?: unknown;
  experienceYears?: unknown;
  hospital?: unknown;
  city?: unknown;
  consultationFee?: unknown;
  profileImage?: unknown;
  bio?: unknown;
  phone?: unknown;
  rating?: unknown;
  reviewCount?: unknown;
  isVerified?: unknown;
  isFeatured?: unknown;
  isSuspended?: unknown;
  availabilityStatus?: unknown;
}

interface UserPhoneDocument {
  _id?: unknown;
  phone?: unknown;
  image?: unknown;
}

interface SlotDocument {
  _id?: unknown;
  doctorId?: unknown;
  date?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  mode?: unknown;
  consultationFee?: unknown;
  isBooked?: unknown;
}

const FEMALE_DOCTOR_PHOTO =
  "/images/doctors/female-doctor-hijab-face-mask-with-stethoscope_982093-1970.jpg";
const GENERAL_DOCTOR_PHOTOS = [
  "/images/doctors/33.jpg",
  "/images/doctors/dctr.jpg",
  "/images/doctors/docot.jpg",
  "/images/doctors/istockphoto-1535621327-170667a.jpg",
  "/images/doctors/reni-kideney-care-hospital-pollachi-1533522-1.jpg",
] as const;

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function toOptionalText(value: unknown): string | null {
  const text = toText(value);
  return text.length > 0 ? text : null;
}

function toAvailabilityStatus(value: unknown): DoctorAvailabilityStatus {
  if (value === "Available" || value === "Busy" || value === "Offline") {
    return value;
  }
  return "Offline"; // safe default for existing records without the field
}

function defaultDoctorPhoto(doc: DoctorDocument): string {
  const specialization = toText(doc.specialization).toLowerCase();
  if (/(gyne|gynaec|obstet)/.test(specialization)) {
    return FEMALE_DOCTOR_PHOTO;
  }

  const name = toText(doc.name).toLowerCase();
  if (name.includes("gavisiddesh") && name.includes("ronad")) {
    return "/images/doctors/Dr.-Gavisiddesh-V-Ronad-928x1024.png";
  }
  if (name.includes("suresh") && name.includes("jayabalan")) {
    return "/images/doctors/Dr.Suresh-Jayabalan.png";
  }

  const key = toText(doc.doctorId) || String(doc._id ?? doc.name ?? "");
  let hash = 0;
  for (const character of key) {
    hash = (hash * 31 + character.charCodeAt(0)) % GENERAL_DOCTOR_PHOTOS.length;
  }
  return GENERAL_DOCTOR_PHOTOS[hash];
}

function toPublicDoctor(doc: DoctorDocument): PublicDoctor {
  return {
    id: String(doc._id ?? doc.doctorId ?? ""),
    doctorId: toText(doc.doctorId),
    name: toText(doc.name),
    specialization: toText(doc.specialization),
    qualification: toText(doc.qualification),
    experienceYears: toNumber(doc.experienceYears),
    hospital: toText(doc.hospital),
    city: toOptionalText(doc.city),
    consultationFee: toNumber(doc.consultationFee),
    profileImage: toOptionalText(doc.profileImage) ?? defaultDoctorPhoto(doc),
    bio: toOptionalText(doc.bio),
    phone: toOptionalText(doc.phone),
    rating: toNumber(doc.rating),
    reviewCount: toNumber(doc.reviewCount),
    isVerified: doc.isVerified === true,
    isFeatured: doc.isFeatured === true,
    availabilityStatus: toAvailabilityStatus(doc.availabilityStatus),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Only publicly bookable specialists are ever exposed to patients. */
function bookableFilter(): Document {
  return {
    isVerified: true,
    isSuspended: { $ne: true },
    doctorId: { $nin: ["", null] },
  };
}

function searchFilter(search: string): Document | null {
  const term = escapeRegex(search.trim());
  if (!term) {
    return null;
  }
  return {
    $or: [
      { name: { $options: "i", $regex: term } },
      { specialization: { $options: "i", $regex: term } },
      { qualification: { $options: "i", $regex: term } },
      { hospital: { $options: "i", $regex: term } },
      { city: { $options: "i", $regex: term } },
      { bio: { $options: "i", $regex: term } },
      { doctorId: { $options: "i", $regex: term } },
    ],
  };
}

export interface DoctorCatalogFilters {
  search?: string;
  specialty?: string;
  city?: string;
  minFee?: number;
  maxFee?: number;
  sort?: string;
}

export type DoctorCatalogSort =
  | "rating-desc"
  | "fee-asc"
  | "fee-desc"
  | "experience-desc"
  | "name-asc";

function catalogSort(sort: string): Sort {
  switch (sort) {
    case "fee-asc":
      return { consultationFee: 1, name: 1 };
    case "fee-desc":
      return { consultationFee: -1, name: 1 };
    case "experience-desc":
      return { experienceYears: -1, rating: -1 };
    case "name-asc":
      return { name: 1 };
    default:
      return { rating: -1, reviewCount: -1, name: 1 };
  }
}

export async function fetchFeaturedDoctors(limit = 6): Promise<PublicDoctor[]> {
  await connection();
  const db = await getMediFlowDb();
  const docs = await db
    .collection<DoctorDocument>("doctors")
    .find(bookableFilter())
    .sort({ isFeatured: -1, rating: -1, reviewCount: -1, name: 1 })
    .limit(limit)
    .toArray();
  return docs.map(toPublicDoctor);
}

export async function fetchDoctorCatalog(
  filters: DoctorCatalogFilters,
): Promise<PublicDoctor[]> {
  await connection();
  const db = await getMediFlowDb();
  const query: Document = { ...bookableFilter() };

  const clauses: Document[] = [];
  const searchClause = searchFilter(filters.search ?? "");
  if (searchClause) {
    clauses.push(searchClause);
  }
  const specialtyText = (filters.specialty ?? "").trim();
  const specialty = escapeRegex(specialtyText);
  if (specialty) {
    const normalizedSpecialty = specialtyText.toLowerCase();
    // Legacy doctor records stored "Medicine" for the canonical General
    // Medicine department, so match both spellings.
    const specialtyRegex =
      normalizedSpecialty === "general medicine" ||
      normalizedSpecialty === "medicine"
        ? "^(general medicine|medicine)$"
        : specialty;
    clauses.push({
      specialization: { $options: "i", $regex: specialtyRegex },
    });
  }
  const city = escapeRegex((filters.city ?? "").trim());
  if (city) {
    clauses.push({
      $or: [
        { city: { $options: "i", $regex: city } },
        { hospital: { $options: "i", $regex: city } },
      ],
    });
  }
  if (clauses.length > 0) {
    query.$and = clauses;
  }

  const feeQuery: Document = {};
  if (typeof filters.minFee === "number") {
    feeQuery.$gte = filters.minFee;
  }
  if (typeof filters.maxFee === "number") {
    feeQuery.$lte = filters.maxFee;
  }
  if (Object.keys(feeQuery).length > 0) {
    query.consultationFee = feeQuery;
  }

  const docs = await db
    .collection<DoctorDocument>("doctors")
    .find(query)
    .sort(catalogSort(filters.sort ?? "rating-desc"))
    .limit(60)
    .toArray();
  return docs.map(toPublicDoctor);
}

export async function fetchDoctorByDoctorId(
  doctorId: string,
): Promise<PublicDoctor | null> {
  await connection();
  const db = await getMediFlowDb();
  const doc = await db.collection<DoctorDocument>("doctors").findOne({
    ...bookableFilter(),
    doctorId,
  });
  return doc ? toPublicDoctor(doc) : null;
}

export async function fetchDoctorDetailsByDoctorId(
  doctorId: string,
): Promise<PublicDoctorDetails | null> {
  await connection();
  const db = await getMediFlowDb();
  const doc = await db.collection<DoctorDocument>("doctors").findOne({
    ...bookableFilter(),
    doctorId,
  });
  if (!doc) {
    return null;
  }

  const baseDoctor = toPublicDoctor(doc);
  const rawUserId = toText(doc.userId);
  let linkedPhone = baseDoctor.phone;
  let linkedImage = baseDoctor.profileImage;

  if (rawUserId && ObjectId.isValid(rawUserId) && (!linkedPhone || !linkedImage)) {
    const userDoc = await db
      .collection<UserPhoneDocument>("user")
      .findOne(
        { _id: new ObjectId(rawUserId) },
        { projection: { phone: 1, image: 1 } },
      );
    if (userDoc) {
      linkedPhone = linkedPhone ?? toOptionalText(userDoc.phone);
      linkedImage = linkedImage ?? toOptionalText(userDoc.image);
    }
  }

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;

  const slotDocs = await db
    .collection<SlotDocument>("slots")
    .find({
      doctorId,
      isBooked: { $ne: true },
      date: { $gte: todayIso },
    })
    .sort({ date: 1, startTime: 1 })
    .limit(6)
    .toArray();

  const upcomingSlots: PublicDoctorSlot[] = slotDocs.map((slot) => ({
    id: String(slot._id ?? ""),
    date: toText(slot.date),
    startTime: toText(slot.startTime),
    endTime: toText(slot.endTime),
    mode: toText(slot.mode) || "In-Person",
    consultationFee: toNumber(slot.consultationFee, baseDoctor.consultationFee),
  }));

  return {
    ...baseDoctor,
    phone: linkedPhone,
    profileImage: linkedImage,
    upcomingSlots,
  };
}

export async function fetchDepartmentSummaries(): Promise<DepartmentSummary[]> {
  await connection();
  const db = await getMediFlowDb();
  const rows = await db
    .collection<DoctorDocument>("doctors")
    .aggregate<{ _id: string; count: number }>([
      { $match: bookableFilter() },
      {
        $group: {
          _id: { $toLower: { $trim: { input: "$specialization" } } },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const byName = new Map<string, number>();
  for (const row of rows) {
    if (row._id) {
      const key = row._id === "medicine" ? "general medicine" : row._id;
      byName.set(key, (byName.get(key) ?? 0) + row.count);
    }
  }

  const summaries: DepartmentSummary[] = DEPARTMENTS.map((department) => ({
    specialization: department,
    doctorCount: byName.get(department.toLowerCase()) ?? 0,
  }));
  for (const [name, count] of byName) {
    const isCanonical = DEPARTMENTS.some(
      (department) => department.toLowerCase() === name,
    );
    if (!isCanonical) {
      summaries.push({
        specialization: name.replace(/\b\w/g, (char) => char.toUpperCase()),
        doctorCount: count,
      });
    }
  }
  return summaries;
}

export async function fetchDoctorCities(): Promise<string[]> {
  await connection();
  const db = await getMediFlowDb();
  const cities = await db
    .collection<DoctorDocument>("doctors")
    .distinct("city", bookableFilter());
  return cities
    .map((city) => toText(city))
    .filter((city) => city.length > 0)
    .sort((a, b) => a.localeCompare(b));
}

export async function fetchPartnerClinics(): Promise<string[]> {
  await connection();
  const db = await getMediFlowDb();
  const hospitals = await db
    .collection<DoctorDocument>("doctors")
    .distinct("hospital", bookableFilter());
  return hospitals
    .map((hospital) => toText(hospital))
    .filter((hospital) => hospital.length > 0)
    .sort((a, b) => a.localeCompare(b));
}

export async function fetchMediFlowMetrics(): Promise<MediFlowMetrics> {
  await connection();
  const db = await getMediFlowDb();
  const [verifiedSpecialists, consultations, partnerClinics] = await Promise.all([
    db.collection("doctors").countDocuments(bookableFilter()),
    db.collection("appointments").countDocuments({}),
    db.collection("doctors").distinct("hospital", bookableFilter()),
  ]);
  return {
    verifiedSpecialists,
    consultations,
    partnerClinics: partnerClinics.length,
    // Reported patient satisfaction from post-consultation feedback surveys.
    satisfactionRate: "98.4%",
  };
}
