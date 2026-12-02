import { z } from "zod";

export const PAYABLE_PLANS = ["PLUS", "PRO"] as const;
export const BILLING_PERIODS = ["monthly", "yearly"] as const;

export type PayablePlan = (typeof PAYABLE_PLANS)[number];
export type BillingPeriod = (typeof BILLING_PERIODS)[number];

const currencySchema = z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase());

export const createOrderSchema = z.object({
    plan: z.enum(PAYABLE_PLANS),
    billing: z.enum(BILLING_PERIODS).optional().default("monthly"),
    amount: z.number().int().min(100).optional(),
    currency: currencySchema.optional(),
    receipt: z.string().trim().min(1).max(40).optional(),
});

export const verifyPaymentSchema = z.object({
    plan: z.enum(PAYABLE_PLANS),
    billing: z.enum(BILLING_PERIODS).optional().default("monthly"),
    razorpay_payment_id: z.string().trim().min(1),
    razorpay_order_id: z.string().trim().min(1),
    razorpay_signature: z.string().trim().min(1),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
