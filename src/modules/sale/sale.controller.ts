import type { Request, Response } from "express";
import { Router } from "express";
import saleService from "./sale.service";
import { successResponse } from "../../common/response";
import * as validators from "./sale.validation";
import { authentication, authorization, validation } from "../../middleware";
import { RoleEnum } from "../../common/enum";

const router = Router();

router.use(authentication());

router.post("/",
    validation(validators.createSale),
    async (req: Request, res: Response) => {
        const data = await saleService.create(req.body, req.user._id as any);
        return successResponse({ res, status: 201, data });
    });

router.get("/",
    validation(validators.listSales),
    async (req: Request, res: Response) => {
        const { data, pagination } = await saleService.list(req.query as any);
        return successResponse({ res, data: { sales: data, pagination } });
    });

router.get("/reports/daily",
    authorization(RoleEnum.Admin),
    validation(validators.dailyReport),
    async (req: Request, res: Response) => {
        const data = await saleService.dailyReport(req.query as any);
        return successResponse({ res, data });
    });

router.get("/reports/daily-medicines",
    authorization(RoleEnum.Admin),
    validation(validators.dailyReport),
    async (req: Request, res: Response) => {
        const data = await saleService.dailyMedicineSummary(req.query as any);
        return successResponse({ res, data });
    });

router.get("/:id",
    validation(validators.saleId),
    async (req: Request, res: Response) => {
        const data = await saleService.getById(req.params.id as string);
        return successResponse({ res, data });
    });

router.put("/:id/cancel",
    authorization(RoleEnum.Admin),
    validation(validators.saleId),
    async (req: Request, res: Response) => {
        const data = await saleService.cancel(req.params.id as string, req.user._id as any);
        return successResponse({ res, data });
    });

export default router;
