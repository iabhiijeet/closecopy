import { Router } from "express";

export const keepaliveRoutes = Router();

/**
 * Lightweight endpoint for external uptime schedulers.
 *
 * Deliberately does not touch the database or any third-party service: its only
 * job is to generate HTTP traffic so a free Render web service is not spun down
 * for inactivity. Keeping database calls out avoids burning Neon compute hours.
 */
keepaliveRoutes.get("/", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({
        status: "ok",
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});
