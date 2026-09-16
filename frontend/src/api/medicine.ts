import { apiClient } from "./client";
import type { Medicine, Pagination } from "@/types";

export interface MedicineListParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface MedicineInput {
  name: string;
  price: number;
  quantity: number;
  barcode?: string;
  stripsPerBox?: number;
  packagingUnit?: string;
}

export const medicineApi = {
  list: (params: MedicineListParams) =>
    apiClient.get<{ data: { medicines: Medicine[]; pagination: Pagination } }>("/medicine/", {
      params,
    }),

  getById: (id: string) => apiClient.get<{ data: Medicine }>(`/medicine/${id}`),

  getByBarcode: (barcode: string) =>
    apiClient.get<{ data: Medicine }>(`/medicine/barcode/${encodeURIComponent(barcode)}`),

  create: (data: MedicineInput) => apiClient.post<{ data: Medicine }>("/medicine/", data),

  update: (id: string, data: Partial<MedicineInput> & { isActive?: boolean }) =>
    apiClient.put<{ data: Medicine }>(`/medicine/${id}`, data),

  remove: (id: string) => apiClient.delete<{ data: Medicine }>(`/medicine/${id}`),
};
