import prisma from "@/lib/prisma";
import { sendDocumentExpiryEmail } from "@/lib/email";

export interface ProcessExpirationsResult {
  totalChecked: number;
  expiringCount: number;
  criticalCount: number;
  expiredCount: number;
  notificationsCreated: number;
  emailsAttempted: number;
  emailsSent: number;
  errors: string[];
}

/**
 * Checks all active documents and dispatches in-app notifications and emails
 * according to the expiration thresholds and notification intervals.
 * 
 * Rules:
 * 1. Expiring in next month (11 to 30 days): Sends notification every 2nd day.
 * 2. If action not taken and expiry date <= 10 days: Sends notification/email EVERY DAY.
 * 3. Already expired (< 0 days) & action not taken: Sends critical notification/email EVERY DAY.
 * 4. Notifications are assigned to document.branchId so branch staff, owners, and admins can view them.
 */
export async function processDocumentExpirations(forceAll: boolean = false): Promise<ProcessExpirationsResult> {
  const result: ProcessExpirationsResult = {
    totalChecked: 0,
    expiringCount: 0,
    criticalCount: 0,
    expiredCount: 0,
    notificationsCreated: 0,
    emailsAttempted: 0,
    emailsSent: 0,
    errors: [],
  };

  const now = new Date();

  // Find all active/expiring documents where action has NOT been taken
  const documents = await prisma.trackedDocument.findMany({
    where: {
      actionTaken: false,
      status: {
        notIn: ["RENEWED", "ARCHIVED"],
      },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          designation: true,
        },
      },
      branch: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  result.totalChecked = documents.length;

  for (const doc of documents) {
    try {
      const expiry = new Date(doc.expiryDate);
      const diffMs = expiry.getTime() - now.getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      const isExpired = daysRemaining <= 0;
      const isCritical = daysRemaining > 0 && daysRemaining <= 10;
      const isExpiringNextMonth = daysRemaining > 10 && daysRemaining <= 30;

      // Update counters
      if (isExpired) result.expiredCount++;
      else if (isCritical) result.criticalCount++;
      else if (isExpiringNextMonth) result.expiringCount++;

      // If more than 30 days away, ensure status is ACTIVE and skip notification
      if (daysRemaining > 30) {
        if (doc.status !== "ACTIVE") {
          await prisma.trackedDocument.update({
            where: { id: doc.id },
            data: { status: "ACTIVE" },
          });
        }
        continue;
      }

      // Determine required notification interval (in hours)
      // <= 10 days or expired: EVERY DAY (18h window to allow daily cron jitter)
      // 11 to 30 days: EVERY 2ND DAY (38h window)
      const requiredIntervalHours = isCritical || isExpired ? 18 : 38;

      let shouldNotify = forceAll;
      if (!shouldNotify) {
        if (!doc.lastNotificationSentAt) {
          shouldNotify = true;
        } else {
          const hoursSinceLast =
            (now.getTime() - new Date(doc.lastNotificationSentAt).getTime()) / (1000 * 60 * 60);
          if (hoursSinceLast >= requiredIntervalHours) {
            shouldNotify = true;
          }
        }
      }

      // Update document status
      const newStatus = isExpired ? "EXPIRED" : "EXPIRING_SOON";
      if (doc.status !== newStatus) {
        await prisma.trackedDocument.update({
          where: { id: doc.id },
          data: { status: newStatus },
        });
      }

      if (!shouldNotify) {
        continue;
      }

      // Prepare In-App Notification
      const staffSuffix = doc.user ? ` (${doc.user.name})` : "";
      const branchSuffix = doc.branch ? ` - ${doc.branch.name}` : "";

      const title = isExpired
        ? `[EXPIRED] ${doc.title}${staffSuffix}`
        : isCritical
        ? `[URGENT: ${daysRemaining}d left] ${doc.title}${staffSuffix}`
        : `[Expiring in ${daysRemaining}d] ${doc.title}${staffSuffix}`;

      const message = isExpired
        ? `Document "${doc.title}" expired ${Math.abs(daysRemaining)} days ago on ${expiry.toLocaleDateString()}.${branchSuffix} Action is urgently required.`
        : isCritical
        ? `Document "${doc.title}" expires in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"} (${expiry.toLocaleDateString()}).${branchSuffix} No action recorded.`
        : `Document "${doc.title}" is expiring next month on ${expiry.toLocaleDateString()} (${daysRemaining} days remaining).${branchSuffix}`;

      const severity = isExpired ? "EXPIRED" : isCritical ? "CRITICAL" : "WARNING";

      // Create in-app notification
      await prisma.documentNotification.create({
        data: {
          documentId: doc.id,
          branchId: doc.branchId, // Linked to branch so branch staff can see it!
          title,
          message,
          severity,
          daysRemaining,
        },
      });
      result.notificationsCreated++;

      // Collect email recipients
      const recipientEmails: string[] = [...(doc.alertEmails || [])];
      if (doc.user?.email) {
        recipientEmails.push(doc.user.email);
      }
      if (doc.branch?.email) {
        recipientEmails.push(doc.branch.email);
      }

      const uniqueEmails = Array.from(new Set(recipientEmails.filter(Boolean)));

      if (uniqueEmails.length > 0) {
        result.emailsAttempted += uniqueEmails.length;
        const emailRes = await sendDocumentExpiryEmail({
          documentId: doc.id,
          documentTitle: doc.title,
          documentType: doc.documentType,
          documentNumber: doc.documentNumber,
          staffName: doc.user?.name,
          staffEmail: doc.user?.email,
          branchName: doc.branch?.name,
          expiryDate: expiry,
          daysRemaining,
          recipientEmails: uniqueEmails,
          notes: doc.notes,
        });

        result.emailsSent += emailRes.sentCount;
        if (emailRes.errors.length > 0) {
          result.errors.push(...emailRes.errors);
        }
      }

      // Update last notification timestamps on document
      await prisma.trackedDocument.update({
        where: { id: doc.id },
        data: {
          lastNotificationSentAt: now,
          lastEmailSentAt: uniqueEmails.length > 0 ? now : doc.lastEmailSentAt,
          notificationCount: { increment: 1 },
        },
      });
    } catch (docErr: any) {
      console.error(`Error processing document ${doc.id}:`, docErr);
      result.errors.push(`Doc "${doc.title}": ${docErr?.message || "Unknown error"}`);
    }
  }

  return result;
}

