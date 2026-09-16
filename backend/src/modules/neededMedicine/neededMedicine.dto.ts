import { z } from "zod";
import { createNeededMedicine, listNeededMedicines, updateNeededMedicine } from "./neededMedicine.validation";

export type CreateNeededMedicineDTO = z.infer<typeof createNeededMedicine.body>;
export type UpdateNeededMedicineDTO = z.infer<typeof updateNeededMedicine.body>;
export type ListNeededMedicinesQueryDTO = z.infer<typeof listNeededMedicines.query>;
