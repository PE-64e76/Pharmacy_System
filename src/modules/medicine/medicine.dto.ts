import { z } from "zod";
import { createMedicine, listMedicines, updateMedicine } from "./medicine.validation";

export type CreateMedicineDTO = z.infer<typeof createMedicine.body>;
export type UpdateMedicineDTO = z.infer<typeof updateMedicine.body>;
export type ListMedicinesQueryDTO = z.infer<typeof listMedicines.query>;
