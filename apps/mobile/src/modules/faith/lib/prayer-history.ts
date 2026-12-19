import { addDays, dayKey } from "@/lib/day";
import type { PrayerLog } from "./faith-model";

/** Only explicit logs count. A gap is not a missed prayer. */
export function prayerHistory(
	logs: readonly PrayerLog[],
	from: Date,
	days: number,
	missedOnly: boolean,
) {
	const start = dayKey(from);
	const end = dayKey(addDays(from, days));
	return logs
		.filter((log) => log.day >= start && log.day < end && (!missedOnly || log.status === "missed"))
		.sort((a, b) => b.day.localeCompare(a.day) || b.at.localeCompare(a.at));
}
