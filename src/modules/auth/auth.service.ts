import { EmailEnum, RoleEnum } from "../../common/enum";
import { ConflictException, ForbiddenException, NotFoundException } from "../../common/exceptions";
import { IUser } from "../../common/interfaces";
import { RedisService, redisService, TokenService } from "../../common/services";
import { createOtp } from "../../common/utils";
import { emailEmitter, emailTemplate, sendEmail } from "../../common/utils/email";
import { compareHash, generateHash } from "../../common/utils/security";
import { UserRepository } from "../../DB/repository/user.repository";
import { ConfirmEmailDTO, LoginDTO, SignupDTO } from "./auth.dto";

class AuthenticationService {
    private userRepository: UserRepository;
    private redis: RedisService;
    private readonly tokenService: TokenService;
    constructor() {
        this.userRepository = new UserRepository();
        this.redis = redisService;
        this.tokenService = new TokenService();
    }

    private async sendEmailOtp({ title, subject, email }: { title: string, subject: EmailEnum, email: string; }) {
        const blockOtpTTL = await this.redis.ttl(this.redis.blockOtpKey({ email, subject }));
        if (blockOtpTTL > 0) {
            throw new ConflictException(`Sorry we cannot request new otp while the current otp is blocked ${blockOtpTTL}`);
        }
        const currentOtpTTL = await this.redis.ttl(this.redis.otpKey({ email, subject }));
        if (currentOtpTTL > 0) {
            throw new ConflictException(`Sorry we cannot request new otp while the current one is still valid please again after ${currentOtpTTL} seconds`);
        }
        if (await this.redis.get(this.redis.maxTrialOtpKey({ email, subject })) >= 3) {
            await this.redis.set({
                key: this.redis.blockOtpKey({ email, subject }),
                value: 1,
                ttl: 7 * 60
            });
            throw new ConflictException(`Sorry we cannot request new otp while the current otp is blocked ${7 * 60} `);
        }
        const code = createOtp();
        await this.redis.set({
            key: this.redis.otpKey({ email, subject }),
            value: await generateHash({ plaintext: `${code}` }),
            ttl: 120
        });
        await this.redis.deleteKey(this.redis.otpAttemptsKey({ email, subject }));
        await sendEmail({
            to: email,
            subject,
            html: emailTemplate({ code, title })
        });
        if (!await this.redis.get(this.redis.maxTrialOtpKey({ email, subject }))) {
            await this.redis.set({
                key: this.redis.maxTrialOtpKey({ email, subject }),
                value: 1,
                ttl: 6 * 60
            });
        } else {
            await this.redis.incr(this.redis.maxTrialOtpKey({ email, subject }));
        }
    };


    // Six digits can be guessed, so a code stops working after 5 tries. The try is counted
    // before comparing, otherwise many guesses sent at once would all pass the limit.
    private async checkOtp({ email, otp, subject }: { email: string, otp: string, subject: EmailEnum; }): Promise<void> {
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject }));
        if (!hashOtp) {
            throw new NotFoundException("Expired otp");
        }
        const attemptsKey = this.redis.otpAttemptsKey({ email, subject });
        const attempts = await this.redis.incr(attemptsKey);
        await this.redis.expire({ key: attemptsKey, ttl: 120 });
        if (!attempts || attempts > 5) {
            throw new ConflictException("Too many wrong codes, please request a new one");
        }
        if (!await compareHash({ plaintext: otp, cipherText: hashOtp })) {
            throw new ConflictException("Invalid otp");
        }
    }

    private async assertSignupOpen(): Promise<void> {
        if (await this.userRepository.findOne({ filter: { role: RoleEnum.Admin } })) {
            throw new ForbiddenException("Signup is closed, ask the admin to create your account");
        }
    }

    // Databases created before roles existed have no admin: the oldest confirmed account gets it.
    public async ensureAdmin(): Promise<void> {
        if (await this.userRepository.findOne({ filter: { role: RoleEnum.Admin } })) {
            return;
        }
        const [oldest] = await this.userRepository.find({
            filter: { confirmEmail: { $exists: true } },
            options: { sort: { createdAt: 1 }, limit: 1 },
        });
        if (oldest) {
            oldest.role = RoleEnum.Admin;
            await oldest.save();
        }
    }

    // Public signup only sets up the first (admin) account; the role is granted once the email is confirmed.
    public async signup(inputs: SignupDTO): Promise<IUser> {
        await this.assertSignupOpen();
        const user = await this.createAccount(inputs);
        const { email } = inputs;

        emailEmitter.emit("sendEmail", async () => {
            await this.sendEmailOtp({ title: "Verify_Email", subject: EmailEnum.ConfirmEmail, email });
        });

        return user;
    }

    // Called by an admin, who vouches for the email address, so no OTP is needed.
    public async createCashier(inputs: SignupDTO): Promise<IUser> {
        return this.createAccount(inputs, { confirmEmail: new Date() });
    }

    private async createAccount({ email, password, username }: SignupDTO, extra: Partial<IUser> = {}): Promise<IUser> {

        const checkUserExist = await this.userRepository.findOne({
            filter: { email },
            projection: "email",
            options: { lean: true }
        });
        if (checkUserExist) {
            throw new ConflictException("Email exist");
        }

        const user = await this.userRepository.createOne({
            data: {
                username,
                email,
                password: await generateHash({ plaintext: password }),
                ...extra,
            },
        });

        // .create() returns the in-memory document with all fields set, so select:false on the
        // schema does NOT hide the password hash here — it must be stripped explicitly.
        const safeUser = user.toObject();
        delete (safeUser as Partial<IUser>).password;
        return safeUser;
    }

    async confirmEmail({ otp, email }: ConfirmEmailDTO): Promise<void> {
        await this.assertSignupOpen();

        const account = await this.userRepository.findOne({
            filter: { email, confirmEmail: { $exists: false } }
        });
        if (!account) {
            throw new NotFoundException("Fail to find account");
        }

        await this.checkOtp({ email, otp, subject: EmailEnum.ConfirmEmail });

        account.confirmEmail = new Date();
        account.role = RoleEnum.Admin;
        await account.save();

        await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email, subject: EmailEnum.ConfirmEmail })));
        return;
    };

    reSendConfirmEmail = async ({ email }: { email: string; }) => {

        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: false }
            }
        });
        if (!account) {
            throw new NotFoundException("Invalid account");
        }

        await this.sendEmailOtp({ title: "Verify_Email", subject: EmailEnum.ConfirmEmail, email });

        return;
    };

    public async login(inputs: LoginDTO): Promise<{
        access_token: string;
        refresh_token: string;
    }> {
        const { email, password } = inputs;
        const user = await this.userRepository.findOne({
            filter: { email, confirmEmail: { $exists: true } },
            projection: "+password",
            options: {
                lean: false
            }
        });
        if (!user) {
            throw new NotFoundException("Invalid login data");
        }
        if (!await compareHash({ plaintext: password, cipherText: user.password })) {
            throw new NotFoundException("Invalid login data");
        }
        if (!user.isActive) {
            throw new ForbiddenException("This account is disabled");
        }

        return this.tokenService.createLoginCredentials(user);
    }

    // Forgot-password
    requestForgotPasswordCode = async (email: string) => {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: true }
            }
        });
        if (!account) {
            throw new NotFoundException("Invalid Account");
        }
        await this.sendEmailOtp({ title: "Forgot_Password", subject: EmailEnum.ForgotPassword, email });
        return;
    };


    verifyForgotPasswordCode = async (email: string, otp: string) => {
        await this.checkOtp({ email, otp, subject: EmailEnum.ForgotPassword });
    };

    resetForgotPasswordCode = async ({ email, otp, password }: { email: string; otp: string; password: string; }) => {
        await this.verifyForgotPasswordCode(email, otp);
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: true }
            },
            options: {
                lean: false
            }
        });
        if (!account) {
            throw new NotFoundException("Invalid account");
        }
        account.password = await generateHash({ plaintext: password });
        account.changeCredentialsTime = new Date();
        await account.save();

        const [otpKeys, tokenKeys] = await Promise.all([
            this.redis.keys(this.redis.otpKey({ email, subject: EmailEnum.ForgotPassword })),
            this.redis.keys(this.redis.baseRevokeTokenKey(account._id)),
        ]);
        await this.redis.deleteKey([...otpKeys, ...tokenKeys]);

        return;
    };
};

export default new AuthenticationService();
