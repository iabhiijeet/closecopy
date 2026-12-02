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

export function normalizePlan(plan?: string | null): Plan {
  return plan === "PLUS" || plan === "PRO" ? plan : "FREE";
}

export function getPlanLimits(plan?: string | null): PlanLimits {
  return PLAN_LIMITS[normalizePlan(plan)];
}

export function isPaidPlan(plan?: string | null) {
  return normalizePlan(plan) !== "FREE";
}
