import type { Express } from "express";

import { keepaliveRoutes } from "./keepalive.routes.js";
import { memoryRoutes } from "./memory.routes.js";
import { paymentRoutes } from "./payment.routes.js";
import { workspaceRoutes } from "./workspace.routes.js";

export function registerRoutes(app: Express): void {
    app.use("/api/keepalive", keepaliveRoutes);
    app.use("/api/workspaces", workspaceRoutes);
    app.use("/api/memories", memoryRoutes);
    app.use("/api", paymentRoutes);
}
