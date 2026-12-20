import { onDay, type Reading } from "@/modules/health/lib/health-model";

/** Never add two devices' totals together. Prefer the same reading Health displays. */
export function trainingHealth(
	readings: readonly Reading[],
	day: string,
	dailySleep: number | null,
) {
	const steps = onDay(readings, "steps", day);
	const sleep = onDay(readings, "sleep", day);
	return {
		steps: steps?.value ?? null,
		stepSource: steps?.source,
		sleptMinutes: sleep?.value ?? dailySleep,
		sleepSource: sleep?.source ?? (dailySleep === null ? null : "daily"),
	};
}
