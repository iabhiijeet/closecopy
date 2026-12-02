export type Plan = "FREE" | "PLUS" | "PRO";

export const PLAN_LABELS: Record<Plan, string> = {
    FREE: "Free",
    PLUS: "Plus",
    PRO: "Pro",
};

type PlanLimits = {
    workspaces: number;
    artifactsPerWorkspace: number;
};

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
    FREE: { workspaces: 2, artifactsPerWorkspace: 3 },
    PLUS: { workspaces: 10, artifactsPerWorkspace: 50 },
    PRO: { workspaces: 30, artifactsPerWorkspace: 150 },
};

export function normalizePlan(plan: string | null | undefined): Plan {
    return plan === "PLUS" || plan === "PRO" ? plan : "FREE";
}

export function getPlanLimits(plan: string | null | undefined): PlanLimits {
    return PLAN_LIMITS[normalizePlan(plan)];
}

export function isPaidPlan(plan: string | null | undefined) {
    return normalizePlan(plan) !== "FREE";
}

export function planLimitMessage(
    plan: Plan,
    resource: "workspace" | "artifact",
    limit: number,
) {
    const label = PLAN_LABELS[plan];
    const noun =
        resource === "workspace"
            ? `workspace${limit === 1 ? "" : "s"}`
            : `artifact${limit === 1 ? "" : "s"}`;
    const scope = resource === "artifact" ? " per workspace" : "";
    const nextStep =
        plan === "PRO"
            ? "Contact us to increase your limit."
            : "Upgrade to create more.";

    return `${label} plan allows up to ${limit} ${noun}${scope}. ${nextStep}`;
}
