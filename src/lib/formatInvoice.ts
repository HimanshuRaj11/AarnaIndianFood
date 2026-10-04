/**
 * Formats an invoice ID or tracking reference strictly as a number (e.g. 1523).
 * Strips all prefixes, letters, and characters so only numbers are displayed.
 */
export function formatNumericInvoiceId(id: string | number | null | undefined): string {
  if (id === null || id === undefined) return "";
  const str = String(id).trim();
  if (!str) return "";
  // Match trailing number group (e.g. "DELI-INV-1523" -> "1523", "ONL-1002" -> "1002")
  const match = str.match(/(\d+)$/);
  if (match) {
    return match[1];
  }
  // Fallback: strip any non-digit characters
  const digits = str.replace(/\D/g, "");
  return digits || str;
}
