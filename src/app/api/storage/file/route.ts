import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createSignedDownloadUrl } from "@/lib/storage";

const ALLOWED_PREFIXES = ["documents/", "products/", "avatars/", "company/"];

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const key = req.nextUrl.searchParams.get("key")?.replace(/^\/+/, "") || "";
    if (
      !key ||
      key.includes("..") ||
      !ALLOWED_PREFIXES.some((prefix) => key.startsWith(prefix))
    ) {
      return NextResponse.json({ error: "Invalid file key." }, { status: 400 });
    }

    // Enforce branch-level permission for private staff/branch documents
    if (key.startsWith("documents/") && user.role !== "ADMIN" && user.role !== "OWNER") {
      const matchedDoc = await prisma.trackedDocument.findFirst({
        where: {
          fileUrl: { contains: encodeURIComponent(key) },
        },
        select: { branchId: true },
      });

      if (matchedDoc?.branchId && matchedDoc.branchId !== user.branchId) {
        return NextResponse.json(
          { error: "Forbidden: Not permitted to view documents for this branch." },
          { status: 403 }
        );
      }
    }

    const signed = await createSignedDownloadUrl(key, 120);
    if (!signed.success || !signed.url) {
      return NextResponse.json(
        { error: signed.error || "Failed to retrieve file." },
        { status: 500 }
      );
    }

    return NextResponse.redirect(signed.url, { status: 302 });
  } catch (error: unknown) {
    console.error("Storage file access error:", error);
    const msg = error instanceof Error ? error.message : "Failed to open file.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
