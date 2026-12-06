export type ClientStorageFolder = "products" | "avatars" | "company" | "documents";

export const CLIENT_MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const CLIENT_MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates and uploads a file to Cloudflare R2 (via direct presigned PUT first,
 * with automatic fallback to /api/upload if presign is unavailable or CORS is not set).
 */
export async function uploadFileToCloud(
  file: File,
  folder: ClientStorageFolder
): Promise<string> {
  const isImage = file.type.startsWith("image/");
  const isPdf = file.type === "application/pdf";

  if (folder === "documents") {
    if (!isImage && !isPdf) {
      throw new Error(`File "${file.name}" must be a PDF or image.`);
    }
    if (file.size > CLIENT_MAX_DOCUMENT_BYTES) {
      throw new Error(`Document "${file.name}" exceeds the 5 MB limit.`);
    }
  } else {
    if (!isImage) {
      throw new Error(`File "${file.name}" must be an image.`);
    }
    if (file.size > CLIENT_MAX_IMAGE_BYTES) {
      throw new Error(`Image "${file.name}" exceeds the 2 MB limit.`);
    }
  }

  // 1. Request presigned upload URL (bypasses serverless 4.5 MB limit for 5 MB docs)
  try {
    const presignRes = await fetch("/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        folder,
        filename: file.name,
        contentType: file.type || (isPdf ? "application/pdf" : "image/png"),
        sizeBytes: file.size,
      }),
    });

    if (presignRes.ok) {
      const presignData = (await presignRes.json()) as {
        mode?: "presigned" | "server";
        uploadUrl?: string;
        fileUrl?: string;
        cacheControl?: string;
      };

      if (presignData.mode === "presigned" && presignData.uploadUrl && presignData.fileUrl) {
        try {
          const headers: Record<string, string> = {
            "Content-Type": file.type || (isPdf ? "application/pdf" : "image/png"),
          };
          if (presignData.cacheControl) {
            headers["Cache-Control"] = presignData.cacheControl;
          }

          const putRes = await fetch(presignData.uploadUrl, {
            method: "PUT",
            headers,
            body: file,
          });

          if (putRes.ok) {
            return presignData.fileUrl;
          }
        } catch {
          // Direct PUT failed (typically R2 CORS not yet configured); fall through to server upload
        }
      }
    }
  } catch {
    // Fall through to /api/upload
  }

  // 2. Fallback: Server-side upload via /api/upload
  const formData = new FormData();
  formData.append("folder", folder);
  formData.append("file", file);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await res.json()) as { success?: boolean; url?: string; error?: string };
  if (!res.ok || !data.success || !data.url) {
    throw new Error(data.error || `Failed to upload "${file.name}".`);
  }

  return data.url;
}
