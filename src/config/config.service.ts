import { config } from "dotenv";
import { resolve } from "node:path";

process.env.TZ = process.env.TZ || "Africa/Cairo";

const env = process.env.NODE_ENV || "development";
config({ path: resolve(`.env.${env}`), quiet: true });
config({ path: resolve(".env"), override: false, quiet: true });

export const NODE_ENV = env;
export const PORT = Number(process.env.PORT || 3000);
export const DB_URI = process.env.DB_URI;

export const APPLICATION_NAME = process.env.APPLICATION_NAME as string;
export const APP_EMAIL_PASSWORD = process.env.APP_EMAIL_PASSWORD as string;
export const APP_EMAIL = process.env.APP_EMAIL as string;

export const REDIS_URI = process.env.REDIS_URI;

export const SALT_ROUND = parseInt(process.env.SALT_ROUND ?? "10", 10);

export const USER_ACCESS_TOKEN_SECRET_KEY = process.env.USER_ACCESS_TOKEN_SECRET_KEY as string;
export const USER_REFRESH_TOKEN_SECRET_KEY = process.env.USER_REFRESH_TOKEN_SECRET_KEY as string;

export const REFRESH_TOKEN_EXPIRES_IN = parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN || "86400", 10);
export const ACCESS_TOKEN_EXPIRES_IN = parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN || "3600", 10);

// Parse a comma-separated origin list robustly: trim whitespace and strip any wrapping
// quotes from each entry (the raw env value is sometimes written as `"a", "b"`, and a
// literal quote character never matches a real Origin header, so previously this list
// silently matched nothing and every cross-origin request — including the frontend dev
// server — was rejected).
function parseOrigins(raw: string | undefined): string[] {
    if (!raw) return [];
    return raw
        .split(",")
        .map((origin) => origin.trim().replace(/^['"]|['"]$/g, "").trim())
        .filter(Boolean);
}

const configuredOrigins = parseOrigins(process.env.ORIGINS);

// In development, always allow the standard local frontend dev-server origins (Vite's
// default port and its preview port, on both localhost and 127.0.0.1) in addition to
// whatever is explicitly configured, so `npm run dev` works out of the box. Production
// is left strictly to whatever ORIGINS is explicitly set to.
const DEV_DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
];

export const ORIGINS =
    NODE_ENV === "production"
        ? configuredOrigins
        : Array.from(new Set([...configuredOrigins, ...DEV_DEFAULT_ORIGINS]));

// JWT "issuer" claim. Fixed and server-configured on purpose — never build it from a
// request's Host/protocol headers, since those are client-supplied and can be spoofed.
export const TOKEN_ISSUER = process.env.TOKEN_ISSUER || APPLICATION_NAME || "pharmacy-system";
