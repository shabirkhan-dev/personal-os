import type { Block, DayPlan, Routine, PlanSnapshot } from "./daily-model";
import { reconcilePlan } from "./replan";

/** A saved empty list explicitly ends all routines. Legacy plans carry no instructions. */
export function routinesFor(plans: readonly DayPlan[], day: string): Routine[] {
	let latest: DayPlan | undefined;
	for (const plan of plans) {
		if (plan.id <= day && plan.routines && (!latest || latest.id < plan.id)) latest = plan;
	}
	return latest?.routines ?? [];
}

export function personalBlocks(
	routines: readonly Routine[],
	weekday: number,
	carry: readonly Block[],
) {
	const byId = new Map(carry.map((item) => [item.id, item]));
	const weekend = weekday === 0 || weekday === 6;
	for (const { block, cadence, weekday: anchor } of routines) {
		if (cadence === "Weekly" && weekday !== anchor) continue;
		if (cadence === "Weekdays" && weekend) continue;
		if (cadence === "Weekends" && !weekend) continue;
		byId.set(block.id, block);
	}
	return [...byId.values()];
}

/** Restoring a saved version must not orphan any session recorded since that save. */
export function restoreDraft(
	snapshot: PlanSnapshot,
	current: readonly Block[],
	tracked: readonly string[],
	live: readonly Block[],
	now: number,
): PlanSnapshot {
	const keep = current.filter((item) => tracked.includes(item.id));
	return {
		routines: snapshot.routines,
		blocks: reconcilePlan(
			[...snapshot.blocks.filter((item) => !keep.some((row) => row.id === item.id)), ...keep],
			live,
			now,
		),
	};
}
