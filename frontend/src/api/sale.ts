import { apiClient } from "./client";
import type {
  CreateSaleItemInput,
  DailyMedicineSummary,
  DailyReport,
  PaymentType,
  Pagination,
  Sale,
  SaleStatus,
} from "@/types";

export interface CreateSalePayload {
  items: CreateSaleItemInput[];
  discount?: number;
  paymentType: PaymentType;
  notes?: string;
}

export interface SaleListParams {
  status?: SaleStatus;
  startDate?: string;
  endDate?: string;
  invoiceNumber?: string;
  page?: number;
  limit?: number;
}

export const saleApi = {
  create: (payload: CreateSalePayload) => apiClient.post<{ data: Sale }>("/sale/", payload),

  list: (params: SaleListParams) =>
    apiClient.get<{ data: { sales: Sale[]; pagination: Pagination } }>("/sale/", { params }),

  getById: (id: string) => apiClient.get<{ data: Sale }>(`/sale/${id}`),

  cancel: (id: string) => apiClient.put<{ data: Sale }>(`/sale/${id}/cancel`),

  dailyReport: (date?: string) =>
    apiClient.get<{ data: DailyReport }>("/sale/reports/daily", { params: { date } }),

  dailyMedicineSummary: (date?: string) =>
    apiClient.get<{ data: DailyMedicineSummary }>("/sale/reports/daily-medicines", {
      params: { date },
    }),
};
