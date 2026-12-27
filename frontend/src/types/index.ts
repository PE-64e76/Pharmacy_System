// Types mirror the backend interfaces exactly (see src/common/interfaces on the API).

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  role: "admin" | "cashier";
  confirmEmail?: string;
  changeCredentialsTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Medicine {
  _id: string;
  name: string;
  price: number;
  quantity: number; // total strips in stock when stripsPerBox is set, else plain unit count
  barcode?: string;
  isActive: boolean;
  stripsPerBox?: number;
  packagingUnit?: string;
  // virtuals
  pricePerStrip?: number;
  boxCount?: number;
  remainderStrips?: number;
  createdAt: string;
  updatedAt: string;
}

export type NeededMedicine = Omit<Medicine, "isActive">;

export interface Service {
  _id: string;
  name: string;
  price: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SaleItemSource = "medicine" | "neededMedicine" | "service";
export type SaleItemUnit = "box" | "strip";

export interface CreateSaleItemInput {
  medicineId: string;
  quantity: number;
  source: SaleItemSource;
  unit: SaleItemUnit;
}

export type PaymentType = "cash" | "visa";
export type SaleStatus = "completed" | "cancelled" | "pending";

export interface SaleItem {
  medicineId: string;
  medicineName: string;
  barcode?: string;
  quantity: number;
  price: number;
  total: number;
  itemSource: "Medicine" | "NeededMedicine" | "Service";
  unit: SaleItemUnit;
  boxPrice: number;
  stripsPerBox?: number;
  packagingUnit?: string;
}

export interface CashierRef {
  _id: string;
  firstName: string;
  lastName: string;
}

export interface Sale {
  _id: string;
  invoiceNumber: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  cashierId: CashierRef | string;
  paymentType: PaymentType;
  status: SaleStatus;
  notes?: string;
  cancelledBy?: CashierRef | string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyReport {
  date: string;
  totalSales: number;
  completedSales: number;
  cancelledSales: number;
  totalRevenue: number;
  totalDiscount: number;
  totalItems: number;
  averageSale: number;
  paymentSummary: {
    cash: { count: number; total: number };
    visa: { count: number; total: number };
  };
}

export interface DailyMedicineSummaryItem {
  medicineId: string;
  itemSource: "Medicine" | "NeededMedicine";
  name: string;
  quantitySold: number;
  stripsPerBox?: number;
  packagingUnit?: string;
  boxesSold?: number;
  remainderStripsSold?: number;
  revenue: number;
}

export interface DailyServiceSummaryItem {
  serviceId: string;
  name: string;
  quantitySold: number;
  revenue: number;
}

export interface DailyMedicineSummary {
  date: string;
  medicines: DailyMedicineSummaryItem[];
  services: DailyServiceSummaryItem[];
}

// Cart (POS) — client-side only
export interface CartItem {
  medicineId: string;
  source: SaleItemSource;
  unit: SaleItemUnit;
  name: string;
  price: number;
  quantity: number;
  barcode?: string;
  stripsPerBox?: number;
  boxPrice?: number;
  packagingUnit?: string;
  /** Snapshot of stock (in strips, or plain count for services) at the moment the item was added. */
  stockQuantity: number;
}

