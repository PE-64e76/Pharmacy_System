import { Request, Response, Router } from "express";
import { successResponse } from "../../common/response";
import userService from "./user.service";
import authService from "../auth/auth.service";
import { signup } from "../auth/auth.validation";
import { updateAccount } from "./user.validation";
import { authentication, authorization, validation } from "../../middleware";
import { RoleEnum, TokenTypeEnum } from "../../common/enum";


const router = Router();

router.post(
    "/logout",
    authentication(),
    async (req: Request, res: Response) => {
        const status = await userService.logout(req.body.flag, req.user, req.decoded as { sub: string, iat: number, jti: string; });
        return successResponse({ res, status });
    });

router.post("/",
    authentication(),
    authorization(RoleEnum.Admin),
    validation(signup),
    async (req: Request, res: Response) => {
        const data = await authService.createCashier(req.body);
        return successResponse({ res, status: 201, data });
    });

router.get("/accounts",
    authentication(),
    authorization(RoleEnum.Admin),
    async (_req: Request, res: Response) => {
        const data = await userService.listAccounts();
        return successResponse({ res, data });
    });

router.patch("/accounts/:id",
    authentication(),
    authorization(RoleEnum.Admin),
    validation(updateAccount),
    async (req: Request, res: Response) => {
        const data = await userService.updateAccount(req.params.id as string, req.body, req.user);
        return successResponse({ res, data });
    });

router.get("/",
    authentication(),
    async (req: Request, res: Response) => {
        const data = await userService.profile(req.user);
        return successResponse({ res, data });
    });

router.post(
    "/rotate-token",
    authentication(TokenTypeEnum.REFRESH),
    async (req, res) => {
        const credentials = await userService.rotateToken(req.user, req.decoded as { sub: string, iat: number, expiresIn: number, jti: string; });
        return successResponse({ res, status: 201, data: { ...credentials } });
    });

export default router;
