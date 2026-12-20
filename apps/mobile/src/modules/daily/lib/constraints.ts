import type { Block } from "./daily-model";

export const reservedStart = (item: Block) => item.minutes - (item.preparation ?? 0);
export const reservedEnd = (item: Block) =>
	item.minutes + (item.length || 15) + (item.recovery ?? 0);

export function createsCycle(items: readonly Block[], id: string, after: string | undefined) {
	const seen = new Set([id]);
	const parent = new Map(items.map((item) => [item.id, item.after]));
	while (after) {
		if (seen.has(after)) return true;
		seen.add(after);
		after = parent.get(after);
	}
	return false;
}

/** Respect priority among eligible tasks. Leave imported cycles visible for repair. */
export function ordered(items: readonly Block[]) {
	const remaining = new Map(items.map((item) => [item.id, item]));
	const result: Block[] = [];
	while (remaining.size) {
		const ready = [...remaining.values()].find((item) => !item.after || !remaining.has(item.after));
		if (!ready) break;
		remaining.delete(ready.id);
		result.push(ready);
	}
	return { result, blocked: [...remaining.values()] };
}

export function orderWarnings(
	items: readonly (Block & { done: boolean; activity?: { state: string } })[],
) {
	const warnings: string[] = [];
	for (const item of items) {
		if (item.done || !item.after || item.activity?.state === "skipped") continue;
		const parent = items.find((other) => other.id === item.after);
		if (!parent || parent.activity?.state === "skipped")
			warnings.push(`${item.title} needs a missing or skipped task. Change its order.`);
		else if (!parent.done && reservedEnd(parent) > reservedStart(item))
			warnings.push(`Schedule ${item.title} after ${parent.title}.`);
	}
	return warnings;
}
