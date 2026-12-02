import "dotenv/config";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

const clientUrl =
    process.env.CLIENT_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000";

export const auth = betterAuth({
    database: new Pool({
        connectionString: process.env.DATABASE_URL,
    }),
    // The frontend proxies `/api/*` to this API, so the browser-facing auth
    // origin is the frontend. Making it the base URL sends Google back through
    // that proxy, where the state cookie is first-party and can be validated.
    baseURL: clientUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [clientUrl],
    onAPIError: {
        // Keep OAuth failures on the frontend instead of redirecting users to
        // the API host (for example `/?error=state_mismatch` on Render).
        errorURL: `${clientUrl}/login`,
    },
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
});
