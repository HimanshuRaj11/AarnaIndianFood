import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { processDocumentExpirations } from "@/lib/documentNotificationEngine";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return handleCheck(req);
}

export async function POST(req: NextRequest) {
  return handleCheck(req);
}

async function handleCheck(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    const isCronAuthorized = cronSecret && authHeader === `Bearer ${cronSecret}`;

    if (!isCronAuthorized) {
      // Check if logged-in user is an ADMIN or OWNER
      const user = await getCurrentUser();
      if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
        return NextResponse.json(
          { error: "Unauthorized. Admin or Owner authentication required, or valid CRON_SECRET." },
          { status: 401 }
        );
      }
    }

    const { searchParams } = new URL(req.url);
    const force = searchParams.get("force") === "true";

    const result = await processDocumentExpirations(force);

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      result,
    });
  } catch (error: any) {
    console.error("Cron check expirations error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process document expirations." },
      { status: 500 }
    );
  }
}

