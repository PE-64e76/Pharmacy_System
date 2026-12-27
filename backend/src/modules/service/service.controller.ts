import type { Request, Response } from "express";
import { Router } from "express";
import serviceService from "./service.service";
import { successResponse } from "../../common/response";
import * as validators from "./service.validation";
import { authentication, authorization, validation } from "../../middleware";
import { RoleEnum } from "../../common/enum";

const router = Router();

router.use(authentication());

router.post("/",
    authorization(RoleEnum.Admin),
    validation(validators.createService),
    async (req: Request, res: Response) => {
        const data = await serviceService.create(req.body);
        return successResponse({ res, status: 201, data });
    });

router.get("/",
    validation(validators.listServices),
    async (req: Request, res: Response) => {
        const { data, pagination } = await serviceService.list(req.query as any);
        return successResponse({ res, data: { services: data, pagination } });
    });

router.get("/:id",
    validation(validators.serviceId),
    async (req: Request, res: Response) => {
        const data = await serviceService.getById(req.params.id as string);
        return successResponse({ res, data });
    });

router.put("/:id",
    authorization(RoleEnum.Admin),
    validation(validators.updateService),
    async (req: Request, res: Response) => {
        const data = await serviceService.update(req.params.id as string, req.body);
        return successResponse({ res, data });
    });

router.delete("/:id",
    authorization(RoleEnum.Admin),
    validation(validators.serviceId),
    async (req: Request, res: Response) => {
        const data = await serviceService.delete(req.params.id as string);
        return successResponse({ res, data });
    });

export default router;
