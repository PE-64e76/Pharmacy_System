import { HydratedDocument } from "mongoose";
import { IUser } from "../../common/interfaces";
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config.service";
import { ConflictException } from "../../common/exceptions";
import { redisService, RedisService, TokenService } from "../../common/services";
import { LogoutEnum } from "../../common/enum";



class UserService {
    private readonly tokenService: TokenService;
    private readonly redis: RedisService;
    constructor() {
        this.tokenService = new TokenService();
        this.redis = redisService;
    }
    async profile(user: HydratedDocument<IUser>) {
        return user;
    }

    async rotateToken(user: HydratedDocument<IUser>, { sub, iat, jti }: { sub: string, iat: number, expiresIn: number, jti: string; }) {
        if (Date.now() + 30000 < (iat + ACCESS_TOKEN_EXPIRES_IN) * 1000) {
            throw new ConflictException("Current access session still valid");
        }
        await this.tokenService.createRevokeToken({ userId: sub, jti, ttl: REFRESH_TOKEN_EXPIRES_IN });
        return this.tokenService.createLoginCredentials(user);
    };

    async logout(flag: LogoutEnum, user: HydratedDocument<IUser>, { sub, jti }: { sub: string, iat: number, jti: string; }) {
        let status = 200;
        switch (flag) {
            case LogoutEnum.All:
                user.changeCredentialsTime = new Date();
                await user.save();
                await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)));
                break;
            default:
                await this.tokenService.createRevokeToken({ userId: sub, jti, ttl: REFRESH_TOKEN_EXPIRES_IN });
                status = 201;
                break;
        }
        return status;
    };
}

export default new UserService();
