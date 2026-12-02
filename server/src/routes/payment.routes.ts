import { Router } from "express";

import {
    createOrder,
    verifyPayment,
} from "../controllers/payment.controller.js";
import { requireAuth } from "../middleware/require-user.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";

export const paymentRoutes = Router();

paymentRoutes.post("/create-order", requireAuth, asyncHandler(createOrder));
paymentRoutes.post(
    "/verify-payment",
    requireAuth,
    asyncHandler(verifyPayment),
);
