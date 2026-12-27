import type { Request, Response } from "express";
import { Router } from "express";
import neededMedicineService from "./neededMedicine.service";
import { successResponse } from "../../common/response";
import * as validators from "./neededMedicine.validation";
import { authentication, validation } from "../../middleware";

const router = Router();

router.use(authentication());

router.post("/",
    validation(validators.createNeededMedicine),
    async (req: Request, res: Response) => {
        const data = await neededMedicineService.create(req.body);
        return successResponse({ res, status: 201, data });
    });

router.get("/",
    validation(validators.listNeededMedicines),
    async (req: Request, res: Response) => {
        const { data, pagination } = await neededMedicineService.list(req.query as any);
        return successResponse({ res, data: { neededMedicines: data, pagination } });
    });

router.get("/barcode/:barcode",
    validation(validators.neededMedicineByBarcode),
    async (req: Request, res: Response) => {
        const data = await neededMedicineService.getByBarcode(req.params.barcode as string);
        return successResponse({ res, data });
    });

router.get("/:id",
    validation(validators.neededMedicineId),
    async (req: Request, res: Response) => {
        const data = await neededMedicineService.getById(req.params.id as string);
        return successResponse({ res, data });
    });

router.put("/:id",
    validation(validators.updateNeededMedicine),
    async (req: Request, res: Response) => {
        const data = await neededMedicineService.update(req.params.id as string, req.body);
        return successResponse({ res, data });
    });

router.delete("/:id",
    validation(validators.neededMedicineId),
    async (req: Request, res: Response) => {
        const data = await neededMedicineService.delete(req.params.id as string);
        return successResponse({ res, data });
    });

export default router;
