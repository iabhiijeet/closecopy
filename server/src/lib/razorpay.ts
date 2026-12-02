import { createRequire } from "node:module";

import { AppError } from "../types/app-error.js";
import type { BillingPeriod, PayablePlan } from "../validators/payment.validator.js";

const require = createRequire(import.meta.url);
const Razorpay = require("razorpay") as new (options: {
    key_id: string;
    key_secret: string;
}) => RazorpayClient;

type RazorpayOrder = {
    id: string;
    amount: number | string;
    currency: string;
    notes?: Record<string, string>;
};

type RazorpayClient = {
    orders: {
        create(input: {
            amount: number;
            currency: string;
            receipt: string;
            notes: Record<string, string>;
        }): Promise<RazorpayOrder>;
        fetch(id: string): Promise<RazorpayOrder>;
    };
};

export const RAZORPAY_CURRENCY =
    process.env.RAZORPAY_CURRENCY?.trim().toUpperCase() || "INR";

function readAmountEnv(name: string, fallback: number) {
    const raw = process.env[name]?.trim();
    if (!raw) return fallback;

    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 100) return fallback;
    return parsed;
}

export const PLAN_PAYMENT_AMOUNTS_PAISE: Record<
    PayablePlan,
    Record<BillingPeriod, number>
> = {
    PLUS: {
        monthly: readAmountEnv("RAZORPAY_PLUS_AMOUNT_PAISE", 1900),
        yearly: readAmountEnv("RAZORPAY_PLUS_YEARLY_AMOUNT_PAISE", 18000),
    },
    PRO: {
        monthly: readAmountEnv("RAZORPAY_PRO_AMOUNT_PAISE", 3900),
        yearly: readAmountEnv("RAZORPAY_PRO_YEARLY_AMOUNT_PAISE", 37200),
    },
};

export function getPlanAmountPaise(plan: PayablePlan, billing: BillingPeriod) {
    return PLAN_PAYMENT_AMOUNTS_PAISE[plan][billing];
}

function readCredential(name: string) {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new AppError(500, "Razorpay payments are not configured");
    }
    return value;
}

export function getRazorpayCredentials() {
    return {
        keyId: readCredential("RAZORPAY_KEY_ID"),
        keySecret: readCredential("RAZORPAY_KEY_SECRET"),
    };
}

let client: RazorpayClient | null = null;

export function getRazorpayClient() {
    if (client) return client;

    const { keyId, keySecret } = getRazorpayCredentials();
    client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    return client;
}
