import prisma from "../lib/db.js";
import type { Plan } from "../lib/plans.js";

export function findUserPlanById(userId: string) {
    return prisma.user.findUnique({
        where: { id: userId },
        select: { plan: true },
    });
}

export function updateUserPlanById(userId: string, plan: Plan) {
    return prisma.user.update({
        where: { id: userId },
        data: { plan },
        select: { plan: true },
    });
}
