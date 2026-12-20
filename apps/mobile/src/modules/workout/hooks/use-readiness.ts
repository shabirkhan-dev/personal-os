import { healthReadings } from "@/modules/health/data/collections";
import { trainingHealth } from "../lib/training-health";
import { useMemo } from "react";
import { useCollection } from "@/lib/db/collection";
import { dayKey } from "@/lib/day";
import { sleepLogs } from "@/modules/daily/data/collections";
import { sleptMinutes } from "@/modules/daily/lib/daily-math";
import { readiness } from "../lib/stats";
import type { Session } from "../lib/training-model";

/** Today's readiness: last night's sleep from Daily life (when logged) and recent training. */
export function useReadiness(sessions: readonly Session[], now: Date) {
	const health = useCollection(healthReadings);
	const sleep = useCollection(sleepLogs);
	const today = dayKey(now);
	const lastNight = sleep.data?.find((log) => log.id === today) ?? null;
	return useMemo(() => {
		const metrics = trainingHealth(
			health.data ?? [],
			today,
			lastNight ? sleptMinutes(lastNight) : null,
		);
		return { ...readiness({ sleptMinutes: metrics.sleptMinutes, sessions, now }), ...metrics };
	}, [health.data, today, lastNight, sessions, now]);
}
