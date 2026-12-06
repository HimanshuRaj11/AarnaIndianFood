import React from "react";
import prisma from "@/lib/prisma";
import PublicShell, {
  type PublicBranchData,
  type PublicCompanyData,
} from "./_components/PublicShell";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [companyRow, branchRows] = await Promise.all([
    prisma.company.findFirst(),
    prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        street: true,
        city: true,
        state: true,
        country: true,
        zipCode: true,
        phone: true,
        email: true,
      },
    }),
  ]);

  const company: PublicCompanyData | null = companyRow
    ? {
        name: companyRow.name,
        street: companyRow.street,
        city: companyRow.city,
        state: companyRow.state,
        country: companyRow.country,
        zipCode: companyRow.zipCode,
        email: companyRow.email,
        phone: companyRow.phone,
        website: companyRow.website,
        VATNumber: companyRow.VATNumber,
        logoUrl: companyRow.logoUrl,
        description: companyRow.description,
        currencyName: companyRow.currencyName,
        currencyCode: companyRow.currencyCode,
        currencySymbol: companyRow.currencySymbol,
      }
    : null;

  const branches: PublicBranchData[] = branchRows;

  return (
    <PublicShell company={company} branches={branches}>
      {children}
    </PublicShell>
  );
}
