import { HydratedDocument } from "mongoose";
import { IUser } from "../../common/interfaces";
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config.service";
import { ConflictException, ForbiddenException, NotFoundException } from "../../common/exceptions";
import { redisService, RedisService, TokenService } from "../../common/services";
import { LogoutEnum, RoleEnum } from "../../common/enum";
import { UserRepository } from "../../DB/repository/user.repository";
import { runInTransaction } from "../../DB/transaction";



class UserService {
    private readonly tokenService: TokenService;
    private readonly redis: RedisService;
    private readonly userRepository: UserRepository;
    constructor() {
        this.tokenService = new TokenService();
        this.redis = redisService;
        this.userRepository = new UserRepository();
    }
    async profile(user: HydratedDocument<IUser>) {
        return user;
    }

    async listAccounts() {
        // Not lean, so accounts saved before `isActive` existed still get its default.
        return this.userRepository.find({ filter: { confirmEmail: { $exists: true } }, options: { sort: { createdAt: 1 } } });
    }

    async updateAccount(id: string, data: { role?: RoleEnum | undefined, isActive?: boolean | undefined; }, admin: HydratedDocument<IUser>) {
        if (admin._id.equals(id)) {
            throw new ConflictException("You cannot change your own account");
        }
        return runInTransaction(async () => {
            // Also writing the acting admin makes two admins who demote each other at the same
            // moment conflict, so the system can never end up without an admin.
            const acting = await this.userRepository.updateOne({
                filter: { _id: admin._id, role: RoleEnum.Admin, isActive: { $ne: false } },
                data: { role: RoleEnum.Admin },
            });
            if (acting.matchedCount === 0) {
                throw new ForbiddenException("You are not allowed to access this resource");
            }
            const account = await this.userRepository.findByIdAndUpdate({
                id,
                // Disabling also ends the open sessions, so they stay closed if the account is enabled again.
                data: { ...data, ...(data.isActive === false ? { changeCredentialsTime: new Date() } : {}) },
            });
            if (!account) {
                throw new NotFoundException("Account not found");
            }
            return account;
        });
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
