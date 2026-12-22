import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";

const IMGBB_UPLOAD_ENDPOINT = "https://api.imgbb.com/1/upload";
const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

interface ImgbbUploadResponse {
  data?: {
    url?: string;
    display_url?: string;
    error?: unknown;
  };
  error?: { message?: string } | string | null;
}

/**
 * Avatar upload proxy for the MediFlow profile page. The browser posts the
 * selected image here, this route authenticates the session and forwards the
 * image to ImgBB, and only the hosted URL is returned to the client. The
 * IMGBB_API_KEY stays server-side and is never exposed to the browser.
 */
export async function POST(request: NextRequest) {
  await ensureMediFlowMongoConnection();
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Sign in to upload an avatar." },
      { status: 401 },
    );
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Avatar uploads are not configured on this deployment (missing IMGBB_API_KEY).",
      },
      { status: 503 },
    );
  }

  let file: File | null = null;
  try {
    const formData = await request.formData();
    const candidate = formData.get("image");
    if (candidate instanceof File) {
      file = candidate;
    }
  } catch {
    file = null;
  }
  if (!file || file.size === 0) {
    return NextResponse.json(
      { success: false, message: "Attach an image file to upload." },
      { status: 400 },
    );
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { success: false, message: "Only image files can be used as an avatar." },
      { status: 415 },
    );
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { success: false, message: "Avatar images must be 4 MB or smaller." },
      { status: 413 },
    );
  }

  const base64Image = Buffer.from(await file.arrayBuffer()).toString("base64");
  const uploadBody = new URLSearchParams({
    key: apiKey,
    image: base64Image,
    name: `mediflow-avatar-${session.user.id}`,
  });

  let uploadResponse: Response;
  try {
    uploadResponse = await fetch(IMGBB_UPLOAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: uploadBody.toString(),
      cache: "no-store",
    });
  } catch {
    console.error("ImgBB avatar upload request failed");
    return NextResponse.json(
      {
        success: false,
        message:
          "The image host could not be reached. Please try again in a moment.",
      },
      { status: 502 },
    );
  }

  const payload = (await uploadResponse.json().catch(() => null)) as
    | ImgbbUploadResponse
    | null;
  const hostedUrl =
    payload?.data?.display_url?.trim() || payload?.data?.url?.trim() || "";
  if (!uploadResponse.ok || !hostedUrl) {
    const message =
      typeof payload?.error === "object" && payload.error?.message
        ? payload.error.message
        : "The image host rejected the upload. Try a different image.";
    return NextResponse.json(
      { success: false, message },
      { status: 502 },
    );
  }

  return NextResponse.json({ success: true, data: { url: hostedUrl } });
}
