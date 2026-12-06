import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import DashboardNav from "./_components/DashboardNav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let userAvatar = user.avatarUrl;
  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { avatarUrl: true },
    });
    if (dbUser?.avatarUrl) {
      userAvatar = dbUser.avatarUrl;
    }
  } catch (err) {
    console.warn("Prisma user avatar query fallback:", err);
  }

  return (
    <div className="flex min-h-screen bg-zinc-950 text-white antialiased">
      {/* Sidebar Nav (hidden on native print events) */}
      <div className="print:hidden">
        <DashboardNav role={user.role} userName={user.name} userAvatar={userAvatar} />
      </div>

      {/* Main Workspace Frame */}
      <main className="flex-1 min-w-0 overflow-y-auto h-screen scrollbar-thin bg-zinc-950/25">
        {children}
      </main>
    </div>
  );
}
