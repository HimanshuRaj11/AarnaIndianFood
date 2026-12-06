"use server";

import prisma from "@/lib/prisma";
import { sendContactInquiryEmail } from "@/lib/email";

export async function submitContactInquiry(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const name = (data.name ?? "").trim();
  const email = (data.email ?? "").trim();
  const subject = (data.subject ?? "").trim();
  const message = (data.message ?? "").trim();

  if (name.length < 2) {
    return { success: false, error: "Please enter your full name." };
  }
  if (!email.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (message.length < 5) {
    return { success: false, error: "Please write a message before sending." };
  }

  const company = await prisma.company.findFirst();
  const targetEmail = company?.email?.trim();
  const companyName = company?.name?.trim() || "Aarna Indian Food";

  if (!targetEmail) {
    return {
      success: false,
      error: "No support email is configured for this business. Please reach us by phone.",
    };
  }

  return sendContactInquiryEmail({
    toEmail: targetEmail,
    companyName,
    senderName: name,
    senderEmail: email,
    subject: subject || "Customer Inquiry",
    message,
  });
}
