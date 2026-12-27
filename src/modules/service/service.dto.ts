import { z } from "zod";
import { createService, listServices, updateService } from "./service.validation";

export type CreateServiceDTO = z.infer<typeof createService.body>;
export type UpdateServiceDTO = z.infer<typeof updateService.body>;
export type ListServicesQueryDTO = z.infer<typeof listServices.query>;
