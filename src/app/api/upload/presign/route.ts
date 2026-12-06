import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createPresignedUploadUrl,
  type StorageFolder,
} from "@/lib/storage";

const ALLOWED_FOLDERS = new Set<StorageFolder>([
  "products",
  "avatars",
  "company",
  "documents",
]);

interface PresignBody {
  folder?: string;
  filename?: string;
  contentType?: string;
  sizeBytes?: number;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const body = (await req.json()) as PresignBody;
    const rawFolder = body.folder || "products";
    if (!ALLOWED_FOLDERS.has(rawFolder as StorageFolder)) {
      return NextResponse.json({ error: "Invalid storage folder." }, { status: 400 });
    }

    const filename = body.filename?.trim();
    const contentType = body.contentType?.trim() || "application/octet-stream";
    const sizeBytes = Number(body.sizeBytes || 0);

    if (!filename || sizeBytes <= 0) {
      return NextResponse.json(
        { error: "filename and positive sizeBytes are required." },
        { status: 400 }
      );
    }

    const result = await createPresignedUploadUrl({
      folder: rawFolder as StorageFolder,
      filename,
      contentType,
      sizeBytes,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to create upload URL." },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Presign Upload Error:", error);
    const msg =
      error instanceof Error ? error.message : "Failed to initialize upload.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
