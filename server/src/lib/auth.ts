import "dotenv/config";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

const isProduction = process.env.NODE_ENV === "production";

export const auth = betterAuth({
    database: new Pool({
        connectionString: process.env.DATABASE_URL,
    }),
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [process.env.CLIENT_URL ?? "http://localhost:3000"],
    emailAndPassword: { enabled: true },
    user: {
        additionalFields: {
            plan: {
                type: "string",
                required: false,
                defaultValue: "FREE",
                input: false,
            },
        },
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
    },
    // The frontend (closecopy.abhijeetrao.tech) and API
    // (closecopy-fggd.onrender.com) are different sites, so production
    // session cookies must be SameSite=None; Secure to be sent cross-site.
    // Local development keeps Better Auth's default Lax cookie.
    advanced: isProduction
        ? {
              useSecureCookies: true,
              defaultCookieAttributes: {
                  sameSite: "none",
                  secure: true,
              },
          }
        : undefined,
})
