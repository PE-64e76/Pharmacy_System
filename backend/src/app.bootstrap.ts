import type { Express, Request, Response } from "express";
import express from "express";
import { authRouter, medicineRouter, neededMedicineRouter, saleRouter, serviceRouter, userRouter } from "./modules";
import authService from "./modules/auth/auth.service";
import cors from "cors";
import path from "node:path";
import rateLimit from "express-rate-limit";
import { globalErrorHandler } from "./middleware";
import { connectDB } from "./DB/connection.db";
import { NODE_ENV, ORIGINS, PORT } from "./config/config.service";
import { redisService } from "./common/services";


export const bootstrap = async (): Promise<void> => {
    const app: Express = express();

    // Trust the first hop reverse proxy (load balancer / Nginx / hosting platform) so
    // req.protocol, req.ip, and req.host resolve correctly when not running directly on the internet.
    app.set("trust proxy", 1);

    // Don't advertise the framework to potential attackers.
    app.disable("x-powered-by");

    // Global middleware
    app.use(cors({ origin: ORIGINS.length ? ORIGINS : true }));
    app.use(express.json({ limit: "100kb" }));

    // Rate-limit auth endpoints against brute-force / credential-stuffing attempts.
    app.use("/auth", rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: NODE_ENV === "production" ? 30 : 1000,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: "Too many attempts, please try again later" },
    }));

    // Serve the new frontend (public/, built from the frontend/ project) at "/"
    app.use(express.static(path.join(__dirname, "../public")));

    // App routing
    app.use("/auth", authRouter);
    app.use("/user", userRouter);
    app.use("/medicine", medicineRouter);
    app.use("/needed-medicine", neededMedicineRouter);
    app.use("/service", serviceRouter);
    app.use("/sale", saleRouter);

    // The new frontend is a single-page app (client-side routing via React Router).
    // Any GET request that isn't one of the API prefixes above and isn't a real static
    // file (already handled by express.static, mounted earlier) is a frontend route like
    // "/sales" or "/reports" — serve index.html so the SPA's own router can take over,
    // exactly the same way a direct page load/refresh needs to work.
    app.get(/^(?!\/(auth|user|medicine|needed-medicine|service|sale)(\/|$)).*/, (_req: Request, res: Response) => {
        res.sendFile(path.join(__dirname, "../public/index.html"));
    });

    // Invalid routing
    app.use('/*dummy', (_req: Request, res: Response) => {
        res.status(404).json({ message: "Not Found" });
    });

    // Global error handling
    app.use(globalErrorHandler);

    // DB
    await connectDB();
    await authService.ensureAdmin();

    // Redis
    await redisService.connect();

    // App deploy
    app.listen(PORT, () => {
        const url = `http://localhost:${PORT}`;
        console.log(`🚀 Server is running on port ${PORT}`);
        console.log(`👉 Open the app:  ${url}`);
    });
};
