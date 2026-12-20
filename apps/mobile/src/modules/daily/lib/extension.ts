import { clockOf } from "@/modules/home/lib/module-day";
import { fixedTime } from "./activity";
import { reservedEnd, reservedStart } from "./constraints";
import type { AgendaItem } from "./daily-math";
import type { Block, DailySettings } from "./daily-model";

/** Offer 15 minutes beyond the later of the original end and now. Never move a neighbour. */
export function extend(
	blocks: readonly Block[],
	agenda: readonly AgendaItem[],
	appointments: readonly Block[],
	id: string,
	now: number,
	settings: DailySettings,
) {
	const decline = (reason: string) => ({
		blocks: [...blocks],
		changes: [] as string[],
		unresolved: [reason],
	});
	const item = agenda.find((row) => row.id === id);
	if (!item || item.done || fixedTime(item) || item.activity?.state !== "running")
		return decline("Only a running flexible block can be extended.");
	const end = Math.max(now, item.minutes + item.length) + 15;
	const length = end - item.minutes;
	const until = end + (item.recovery ?? 0);
	const cutoff = settings.bedAt <= settings.wakeAt ? 1440 : settings.bedAt - 60;
	if (length > 600 || until > cutoff || end > (item.deadline ?? 1440))
		return decline("The extension exceeds the block limit, deadline or wind-down time.");
	const occupied = [
		...appointments,
		...agenda.filter(
			(row) =>
				row.id !== id && row.id !== "daily-sleep" && !row.done && row.activity?.state !== "skipped",
		),
	];
	const conflict = occupied.find(
		(row) => reservedStart(row) < until && reservedEnd(row) > reservedEnd(item),
	);
	if (conflict)
		return decline(
			`Extending would overlap ${conflict.title}. Keep the current time or adjust the plan.`,
		);
	const updated = blocks.map((block) =>
		block.id === id ? { ...block, length, detail: `${length} min · extended` } : block,
	);
	return {
		blocks: updated,
		changes: [
			`${item.title} · end at ${clockOf(end)} instead of ${clockOf(item.minutes + item.length)}`,
		],
		unresolved: [] as string[],
	};
}
