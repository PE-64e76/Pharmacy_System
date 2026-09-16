import { apiClient } from "./client";
import type { NeededMedicine, Pagination } from "@/types";
import type { MedicineListParams, MedicineInput } from "./medicine";

export const neededMedicineApi = {
  list: (params: MedicineListParams) =>
    apiClient.get<{ data: { neededMedicines: NeededMedicine[]; pagination: Pagination } }>(
      "/needed-medicine/",
      { params }
    ),

  getById: (id: string) => apiClient.get<{ data: NeededMedicine }>(`/needed-medicine/${id}`),

  getByBarcode: (barcode: string) =>
    apiClient.get<{ data: NeededMedicine }>(
      `/needed-medicine/barcode/${encodeURIComponent(barcode)}`
    ),

  create: (data: MedicineInput) =>
    apiClient.post<{ data: NeededMedicine }>("/needed-medicine/", data),

  update: (id: string, data: Partial<MedicineInput>) =>
    apiClient.put<{ data: NeededMedicine }>(`/needed-medicine/${id}`, data),

  remove: (id: string) => apiClient.delete<{ data: NeededMedicine }>(`/needed-medicine/${id}`),
};
