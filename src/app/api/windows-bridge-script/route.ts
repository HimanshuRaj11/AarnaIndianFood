import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildWindowsBridgeBatFile } from "@/lib/windows-bridge-script";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bat = buildWindowsBridgeBatFile();
  return new NextResponse(bat, {
    status: 200,
    headers: {
      "Content-Type": "application/x-msdos-program",
      "Content-Disposition": 'attachment; filename="pos-print-bridge.bat"',
      "Cache-Control": "no-store",
    },
  });
}
