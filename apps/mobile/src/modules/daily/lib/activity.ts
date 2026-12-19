import { asNumber, asString, isRecord } from "@/lib/storage/parse";
import type { Block } from "./daily-model";

const states = ["running", "paused", "partial", "skipped", "completed"] as const;
export type ActivityState = (typeof states)[number];
export type Activity = {
	id: string;
	state: ActivityState;
	elapsed: number;
	changedAt: number;
	reason: string;
};

export function parseActivity(raw: unknown): Activity | null {
	if (!isRecord(raw)) return null;
	const id = asString(raw.id, "");
	const state = states.find((value) => value === raw.state);
	const changedAt = asNumber(raw.changedAt, 0);
	if (!id || !state || changedAt <= 0) return null;
	return {
		id,
		state,
		changedAt,
		elapsed: Math.max(0, asNumber(raw.elapsed, 0)),
		reason: asString(raw.reason, "").slice(0, 120),
	};
}

export function elapsedMs(activity: Activity, now: number) {
	return (
		activity.elapsed + (activity.state === "running" ? Math.max(0, now - activity.changedAt) : 0)
	);
}

/** Only one clock runs. Starting another block pauses the first at the same instant. */
export function transition(
	items: readonly Activity[],
	id: string,
	state: ActivityState | "reset",
	now: number,
	reason = "",
): Activity[] {
	const before = items.find((item) => item.id === id);
	const rest = items
		.filter((item) => item.id !== id)
		.map((item): Activity =>
			state === "running" && item.state === "running"
				? {
						id: item.id,
						state: "paused",
						elapsed: elapsedMs(item, now),
						changedAt: now,
						reason: item.reason,
					}
				: item,
		);
	if (state === "reset") {
		if (!before?.elapsed) return rest;
		state = "paused";
	}
	return [
		...rest,
		{
			id,
			state,
			elapsed: before ? elapsedMs(before, now) : 0,
			changedAt: now,
			reason: reason.trim().slice(0, 120),
		},
	];
}

export function protectedTime(block: Block) {
	return (
		block.id === "daily-sleep" ||
		block.id.startsWith("faith-") ||
		block.id.startsWith("career-interview-")
	);
}

export function fixedTime(block: Block) {
	return protectedTime(block) || block.fixed === true;
}
