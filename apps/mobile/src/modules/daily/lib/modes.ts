import { readClock } from "./parse-daily-line";
import type { Block } from "./daily-model";
export const MODES = [
	"Catch up",
	"Busy",
	"Low energy",
	"Sick",
	"Travel",
	"Weekend",
	"Ramadan",
	"Exam",
	"Recovery",
	"Custom",
] as const;
export type Adjustment = (typeof MODES)[number];
export const descriptions: Record<Adjustment, string> = {
	"Catch up": "Move missed work forward. Keep full durations where possible.",
	Busy: "Use your shortest useful length for nonessential work.",
	"Low energy": "Use your shortest useful lengths and flag demanding work for review.",
	Sick: "Adjust essentials only, using your shortest useful lengths. Review other work separately.",
	Travel: "Keep your travel window free and flag tasks that need a different location.",
	Weekend: "Start flexible work after your weekend wake time.",
	Ramadan:
		"Keep flexible food blocks outside the fasting window you enter. Check local prayer times separately.",
	Exam: "Reserve the exam window and shorten nonessential work to your minimums.",
	Recovery:
		"Use your shortest useful lengths and leave at least 15 minutes after each flexible block.",
	Custom: "Fit flexible work inside your chosen time window.",
};
export type ModeInput = { from: string; to: string; place: string };
export type DayContext = { from: number; to: number; place: string };
export function windowed(mode: Adjustment) {
	return mode === "Custom" || mode === "Travel" || mode === "Exam" || mode === "Ramadan";
}
export function contextFor(mode: Adjustment, input: ModeInput): DayContext | null {
	const place = input.place.trim();
	if (!windowed(mode)) return { from: 0, to: 1440, place };
	const from = readClock(input.from.toLowerCase(), false);
	const to = readClock(input.to.toLowerCase(), false);
	return from !== null && to !== null && from < to ? { from, to, place } : null;
}
export function reservedWindow(mode: Adjustment, context: DayContext, item: Block): Block[] {
	if (mode !== "Travel" && mode !== "Exam" && !(mode === "Ramadan" && item.module === "food"))
		return [];
	return [
		{
			id: "reserved-window",
			title: mode,
			detail: "",
			minutes: context.from,
			length: context.to - context.from,
			module: "daily-life",
		},
	];
}
export function reviewReason(mode: Adjustment, context: DayContext, item: Block) {
	if (context.place && item.place && context.place.toLowerCase() !== item.place.toLowerCase())
		return `needs ${item.place}`;
	if (mode === "Low energy" && item.demand === "High") return "needs high energy";
	if (mode === "Sick" && item.priority !== "Essential") return "is outside your essentials";
	return null;
}
