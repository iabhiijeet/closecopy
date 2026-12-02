import { createHmac, timingSafeEqual } from "node:crypto";

import {
    getPlanAmountPaise,
    getRazorpayClient,
    getRazorpayCredentials,
    PLAN_PAYMENT_AMOUNTS_PAISE,
    RAZORPAY_CURRENCY,
} from "../lib/razorpay.js";
import { updateUserPlanById } from "../repository/user.repository.js";
import { AppError, ValidationError } from "../types/app-error.js";
import type {
    BillingPeriod,
    CreateOrderInput,
    PayablePlan,
    VerifyPaymentInput,
} from "../validators/payment.validator.js";

function buildReceipt(plan: PayablePlan, userId: string) {
    return `up_${plan.toLowerCase()}_${userId.slice(0, 8)}_${Date.now().toString(36)}`.slice(
        0,
        40,
    );
}

function verifySignature(
    orderId: string,
    paymentId: string,
    signature: string,
) {
    const { keySecret } = getRazorpayCredentials();
    const expected = createHmac("sha256", keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");
    const expectedBuffer = Buffer.from(expected, "hex");
    const receivedBuffer = Buffer.from(signature, "hex");

    return (
        expectedBuffer.length === receivedBuffer.length &&
        timingSafeEqual(expectedBuffer, receivedBuffer)
    );
}

export function getPlanPricing() {
    return {
        currency: RAZORPAY_CURRENCY,
        plans: {
            PLUS: { ...PLAN_PAYMENT_AMOUNTS_PAISE.PLUS },
            PRO: { ...PLAN_PAYMENT_AMOUNTS_PAISE.PRO },
        },
    };
}

export async function createPaymentOrder(
    userId: string,
    input: CreateOrderInput,
) {
    const amount = getPlanAmountPaise(input.plan, input.billing);
    const currency = input.currency ?? RAZORPAY_CURRENCY;

    if (input.amount !== undefined && input.amount !== amount) {
        throw new ValidationError("Amount does not match the selected plan");
    }

    if (currency !== RAZORPAY_CURRENCY) {
        throw new ValidationError(
            `Only ${RAZORPAY_CURRENCY} payments are supported`,
        );
    }

    try {
        const order = await getRazorpayClient().orders.create({
            amount,
            currency,
            receipt: input.receipt ?? buildReceipt(input.plan, userId),
            notes: {
                purpose: "plan_upgrade",
                userId,
                plan: input.plan,
                billing: input.billing,
            },
        });

        return {
            order_id: order.id,
            amount: Number(order.amount),
            currency: order.currency,
            key: getRazorpayCredentials().keyId,
        };
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(500, "Unable to create Razorpay order");
    }
}

export async function verifyPlanPayment(
    userId: string,
    input: VerifyPaymentInput,
) {
    if (
        !verifySignature(
            input.razorpay_order_id,
            input.razorpay_payment_id,
            input.razorpay_signature,
        )
    ) {
        throw new ValidationError("Payment signature is invalid");
    }

    const expectedAmount = getPlanAmountPaise(input.plan, input.billing);
    let order;

    try {
        order = await getRazorpayClient().orders.fetch(input.razorpay_order_id);
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(500, "Unable to verify Razorpay order");
    }

    const notes = order.notes ?? {};
    const matchesOrder =
        notes.purpose === "plan_upgrade" &&
        notes.userId === userId &&
        notes.plan === input.plan &&
        (notes.billing ?? "monthly") === input.billing &&
        Number(order.amount) === expectedAmount &&
        order.currency === RAZORPAY_CURRENCY;

    if (!matchesOrder) {
        throw new ValidationError("Payment does not match the selected plan");
    }

    await updateUserPlanById(userId, input.plan);
    return { verified: true as const, plan: input.plan };
}
