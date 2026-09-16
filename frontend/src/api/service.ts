import { apiClient } from "./client";
import type { Service, Pagination } from "@/types";

export interface ServiceListParams {
  search?: string;
  page?: number;
  limit?: number;
}
export interface ServiceInput {
  name: string;
  price: number;
}

export const serviceApi = {
  list: (params: ServiceListParams) =>
    apiClient.get<{ data: { services: Service[]; pagination: Pagination } }>("/service/", {
      params,
    }),

  getById: (id: string) => apiClient.get<{ data: Service }>(`/service/${id}`),

  create: (data: ServiceInput) => apiClient.post<{ data: Service }>("/service/", data),

  update: (id: string, data: Partial<ServiceInput> & { isActive?: boolean }) =>
    apiClient.put<{ data: Service }>(`/service/${id}`, data),

  remove: (id: string) => apiClient.delete<{ data: Service }>(`/service/${id}`),
};
