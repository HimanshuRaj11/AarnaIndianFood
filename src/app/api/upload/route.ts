import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  uploadFileToStorage,
  validateFileConstraints,
  type StorageFolder,
} from "@/lib/storage";

const ALLOWED_FOLDERS = new Set<StorageFolder>([
  "products",
  "avatars",
  "company",
  "documents",
]);

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const formData = await req.formData();
    const rawFolder = (formData.get("folder") as string) || "products";
    const folder: StorageFolder = ALLOWED_FOLDERS.has(rawFolder as StorageFolder)
      ? (rawFolder as StorageFolder)
      : "products";

    const files = formData.getAll("files") as File[];
    const singleFile = formData.get("file") as File | null;

    const allFiles: File[] = [];
    if (files && files.length > 0) {
      allFiles.push(...files);
    } else if (singleFile) {
      allFiles.push(singleFile);
    }

    if (allFiles.length === 0) {
      return NextResponse.json(
        { error: "No files provided for upload" },
        { status: 400 }
      );
    }

    const uploadedUrls: string[] = [];

    for (const file of allFiles) {
      const validation = validateFileConstraints(
        folder,
        file.type,
        file.size,
        file.name
      );
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.error },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const res = await uploadFileToStorage(buffer, file.name, folder, file.type);
      if (!res.success || !res.url) {
        return NextResponse.json(
          {
            error:
              res.error ||
              `Failed to upload "${file.name}" to Cloudflare R2 storage.`,
          },
          { status: 500 }
        );
      }

      uploadedUrls.push(res.url);
    }

    return NextResponse.json({
      success: true,
      urls: uploadedUrls,
      url: uploadedUrls[0],
    });
  } catch (error: unknown) {
    console.error("Upload API Route Error:", error);
    const msg =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred during file upload.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
