import { addDays, dayKey } from "@/lib/day";
import { dosesOn, type DoseLog, type Medicine } from "./health-model";

/** Same seven completed local days as the adherence percentage. */
export function doseRecap(medicines: readonly Medicine[], logs: readonly DoseLog[], now: Date) {
	const today = dayKey(now);
	const past = Array.from({ length: 7 }, (_, index) => dayKey(addDays(now, -1 - index))).flatMap(
		(day) => dosesOn(medicines, logs, day, 0, today).map((dose) => Object.assign({ day }, dose)),
	);
	return {
		taken: past.filter((row) => row.state === "taken").length,
		total: past.length,
		missed: past.filter((row) => row.state === "missed"),
		skipped: past.filter((row) => row.state === "skipped").length,
	};
}
