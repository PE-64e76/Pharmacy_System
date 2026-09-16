import { Request, Response, Router } from "express";
import { successResponse } from "../../common/response";
import userService from "./user.service";
import { authentication } from "../../middleware";
import { TokenTypeEnum } from "../../common/enum";


const router = Router();

router.post(
    "/logout",
    authentication(),
    async (req: Request, res: Response) => {
        const status = await userService.logout(req.body.flag, req.user, req.decoded as { sub: string, iat: number, jti: string; });
        return successResponse({ res, status });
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
