export interface InvoiceItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  category?: string | null;
  categories?: string[];
}

export interface BranchInfo {
  id: string;
  name: string;
  street?: string;
  city?: string;
  phone?: string;
  email?: string | null;
}

export interface Invoice {
  id: string;
  invoiceId: string;
  invoiceIdTrack?: string;
  clientName: string;
  clientPhone: string;
  subtotal: number;
  discount: number;
  taxAmount: number;
  total: number;
  paymentMode: string;
  cashier: string;
  heldAt?: string | null;
  createdAt: string;
  itemsCount: number;
  items?: InvoiceItem[];
  branch?: BranchInfo | null;
  branchId?: string;
  notes?: string | null;
  invoiceStatus?: string;
  isDeleted?: boolean;
  tableNo?: string | null;
  kotsCount?: number;
  kots?: {
    id: string;
    kotNo: string;
    tableNo?: string | null;
    createdAt?: string;
    status?: string;
  }[];
}

export interface CompanyInfo {
  id?: string;
  name?: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  email?: string | null;
  phone?: string;
  website?: string | null;
  VATNumber?: string | null;
  logoUrl?: string | null;
  currencyName?: string;
  currencyCode?: string;
  currencySymbol?: string;
}
