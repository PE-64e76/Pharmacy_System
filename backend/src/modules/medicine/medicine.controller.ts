import type { Request, Response } from "express";
import { Router } from "express";
import medicineService from "./medicine.service";
import { successResponse } from "../../common/response";
import * as validators from "./medicine.validation";
import { authentication, authorization, validation } from "../../middleware";
import { RoleEnum } from "../../common/enum";

const router = Router();

router.use(authentication());

router.post("/",
    authorization(RoleEnum.Admin),
    validation(validators.createMedicine),
    async (req: Request, res: Response) => {
        const data = await medicineService.create(req.body);
        return successResponse({ res, status: 201, data });
    });

router.get("/",
    validation(validators.listMedicines),
    async (req: Request, res: Response) => {
        const { data, pagination } = await medicineService.list(req.query as any);
        return successResponse({ res, data: { medicines: data, pagination } });
    });

router.get("/barcode/:barcode",
    validation(validators.medicineByBarcode),
    async (req: Request, res: Response) => {
        const data = await medicineService.getByBarcode(req.params.barcode as string);
        return successResponse({ res, data });
    });

router.get("/:id",
    validation(validators.medicineId),
    async (req: Request, res: Response) => {
        const data = await medicineService.getById(req.params.id as string);
        return successResponse({ res, data });
    });

router.put("/:id",
    authorization(RoleEnum.Admin),
    validation(validators.updateMedicine),
    async (req: Request, res: Response) => {
        const data = await medicineService.update(req.params.id as string, req.body);
        return successResponse({ res, data });
    });

router.delete("/:id",
    authorization(RoleEnum.Admin),
    validation(validators.medicineId),
    async (req: Request, res: Response) => {
        const data = await medicineService.delete(req.params.id as string);
        return successResponse({ res, data });
    });

export default router;
