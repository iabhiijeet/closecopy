import type { Request, Response } from "express";

import {
    createPaymentOrder,
    getPlanPricing,
    verifyPlanPayment,
} from "../services/payment.service.js";
import { ValidationError } from "../types/app-error.js";
import { getZodFieldErrors } from "../utils/zod-error.js";
import {
    createOrderSchema,
    verifyPaymentSchema,
} from "../validators/payment.validator.js";

export function getPricing(_req: Request, res: Response) {
    res.json(getPlanPricing());
}

export async function createOrder(req: Request, res: Response) {
    const parsed = createOrderSchema.safeParse(req.body);

    if (!parsed.success) {
        throw new ValidationError(
            "Validation failed",
            getZodFieldErrors(parsed.error),
        );
    }

    const order = await createPaymentOrder(req.session.user.id, parsed.data);
    res.status(201).json(order);
}

export async function verifyPayment(req: Request, res: Response) {
    const parsed = verifyPaymentSchema.safeParse(req.body);

    if (!parsed.success) {
        throw new ValidationError(
            "Validation failed",
            getZodFieldErrors(parsed.error),
        );
    }

    const result = await verifyPlanPayment(req.session.user.id, parsed.data);
    res.json(result);
}
