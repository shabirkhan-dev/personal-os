import { ordered, reservedStart, reservedEnd } from "./constraints";
import { clockOf } from "@/modules/home/lib/module-day";
import { fixedTime, protectedTime } from "./activity";
import { type AgendaItem, freeGaps, MODULE_LABELS } from "./daily-math";
import { type Block, type DailySettings, PRIORITIES } from "./daily-model";

export type Adjustment = "Catch up" | "Low energy" | "Busy";

/** Preserve live commitments even if the saved plan predates an interview or time change. */
export function reconcilePlan(saved: readonly Block[], live: readonly Block[], now = 1440) {
	const anchors = live.filter(protectedTime);
	const ids = new Set(anchors.map((item) => item.id));
	return [
		...saved.filter(
			(item) =>
				!ids.has(item.id) && (item.minutes < now || !item.id.startsWith("career-interview-")),
		),
		...anchors,
	].sort((a, b) => a.minutes - b.minutes);
}

const rank = (item: Block) => PRIORITIES.indexOf(item.priority ?? "Important");
const duration = (item: Block) => item.length || 15;
const overlaps = (a: Block, b: Block) =>
	reservedStart(a) < reservedEnd(b) && reservedStart(b) < reservedEnd(a);
export function collisions(items: readonly Block[], appointments: readonly Block[]) {
	const notes: string[] = [];
	for (const [i, item] of items.entries()) {
		if (item.id === "daily-sleep") continue;
		const clash = [...appointments, ...items.slice(0, i)].find(
			(other) => other.id !== "daily-sleep" && overlaps(item, other),
		);
		if (clash)
			notes.push(
				`${item.title} overlaps ${clash.title} at ${clockOf(Math.max(reservedStart(item), reservedStart(clash)))}.`,
			);
		if (item.deadline !== undefined && item.minutes + duration(item) > item.deadline)
			notes.push(`${item.title} ends after its deadline.`);
	}
	return notes;
}

/** Place flexible work in priority order. Never silently drop work that cannot fit. */
export function propose(
	blocks: readonly Block[],
	agenda: readonly AgendaItem[],
	appointments: readonly Block[],
	settings: DailySettings,
	now: number,
	mode: Adjustment,
	only?: string,
) {
	const byId = new Map(agenda.map((item) => [item.id, item]));
	const movable = blocks.filter((item) => {
		const row = byId.get(item.id);
		return (
			!fixedTime(item) &&
			!row?.done &&
			row?.activity?.state !== "running" &&
			row?.activity?.state !== "skipped" &&
			(!only || item.id === only)
		);
	});
	const occupied = [
		...appointments,
		...blocks.filter(
			(item) => !movable.includes(item) && byId.get(item.id)?.activity?.state !== "skipped",
		),
	];
	const replacements = new Map<string, Block>();
	const changes = new Map<string, string>();
	const unresolved: string[] = [];

	movable.sort(
		(a, b) =>
			rank(a) - rank(b) || (a.deadline ?? 1440) - (b.deadline ?? 1440) || a.minutes - b.minutes,
	);
	const { result, blocked } = ordered(movable);
	for (const item of blocked) {
		occupied.push(item);
		unresolved.push(`Check the circular order for ${item.title}.`);
	}
	for (const item of result) {
		const parent = item.after ? byId.get(item.after) : undefined;
		if (item.after && (!parent || parent.activity?.state === "skipped")) {
			unresolved.push(`${item.title} needs a missing or skipped task. Review its order.`);
			occupied.push(item);
			continue;
		}
		const ready = parent && !parent.done ? reservedEnd(replacements.get(parent.id) ?? parent) : 0;
		const before = item.preparation ?? 0;
		const after = item.recovery ?? 0;
		const limit = occupied
			.filter((other) => other.after === item.id)
			.reduce((end, other) => Math.min(end, reservedStart(other)), 1440);

		const minimum = Math.min(duration(item), item.minimumLength ?? duration(item));
		const desired =
			mode === "Low energy" || (mode === "Busy" && item.priority !== "Essential")
				? minimum
				: duration(item);
		const earliest = only ? Math.max(now, item.minutes) + 15 : Math.max(now, item.minutes);
		const start = Math.ceil(Math.max(earliest, Math.max(now, ready) + before) / 5) * 5;
		const gaps = freeGaps(occupied, settings, 1).map((gap) => ({
			from: Math.max(start, gap.from + before),
			to: Math.min(Math.min(limit, gap.to) - after, item.deadline ?? 1440),
		}));
		const slot =
			gaps.find((gap) => gap.to - gap.from >= desired) ??
			gaps.find((gap) => gap.to - gap.from >= minimum);
		if (!slot) {
			unresolved.push(`${item.title} needs ${minimum} min. Kept its original time for review.`);
			occupied.push(item);
			continue;
		}
		const length = Math.min(desired, slot.to - slot.from);
		if (slot.from === item.minutes && length === duration(item)) {
			occupied.push(item);
			continue;
		}
		const next = {
			...item,
			minutes: slot.from,
			length,
			detail:
				length === duration(item) ? item.detail : `${MODULE_LABELS[item.module]} · ${length} min`,
		};
		occupied.push(next);
		replacements.set(item.id, next);
		changes.set(
			item.id,
			`${item.title} · ${clockOf(item.minutes)} → ${clockOf(slot.from)}${length === duration(item) ? "" : ` · ${length} min instead of ${duration(item)}`}`,
		);
	}
	// An unplaced task reclaims its old slot. Roll back dependent moves as well.
	const held = movable.filter((item) => !replacements.has(item.id));
	for (const original of held) {
		for (const [id, next] of replacements) {
			const invalidOrder =
				(original.after === next.id && reservedEnd(next) > reservedStart(original)) ||
				(next.after === original.id && reservedEnd(original) > reservedStart(next));
			if (!overlaps(original, next) && !invalidOrder) continue;
			const prior = movable.find((item) => item.id === id);
			if (!prior) continue;
			held.push(prior);
			replacements.delete(id);
			changes.delete(id);
			unresolved.push(`${prior.title} conflicts with ${original.title}. Kept its original time.`);
		}
	}
	return {
		blocks: blocks
			.map((item) => replacements.get(item.id) ?? item)
			.sort((a, b) => a.minutes - b.minutes),
		changes: [...changes.values()],
		unresolved,
	};
}

/** Accept additions from a regenerated or AI draft without overwriting user commitments. */
export function refreshDraft(
	current: readonly AgendaItem[],
	ideas: readonly Block[],
	live: readonly Block[],
) {
	const kept: Block[] = current.map(
		({ done: _done, activity: _activity, sourceDone: _sourceDone, ...item }) => item,
	);
	for (const idea of ideas) {
		if (
			kept.some(
				(existing) =>
					existing.id === idea.id ||
					(idea.module === existing.module &&
						idea.title.trim().toLowerCase() === existing.title.trim().toLowerCase()),
			)
		)
			continue;
		if (
			idea.id === "daily-sleep" ||
			idea.module === "faith" ||
			(idea.module === "career" &&
				/^interview\b/i.test(idea.title.trim()) &&
				!/^interview prep/i.test(idea.title.trim())) ||
			idea.title.trim().toLowerCase() === "sleep"
		)
			continue;
		kept.push(idea);
	}
	return reconcilePlan(kept, live);
}
