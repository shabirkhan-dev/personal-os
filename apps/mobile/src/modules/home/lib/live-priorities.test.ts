/// <reference types="bun" />
import { expect, test } from "bun:test";
import type { AgendaItem } from "@/modules/daily/lib/daily-math";
import { priorities } from "./day-moment";
import { livePriorities } from "./live-priorities";
const item = (
	id: string,
	module: AgendaItem["module"],
	minutes: number,
	extra: Partial<AgendaItem> = {},
): AgendaItem => ({
	id,
	module,
	minutes,
	length: 30,
	done: false,
	title: id,
	detail: "",
	...extra,
});
const enabled = ["health", "food", "daily-life", "career", "workout", "finance"] as const;
const status = {
	health: "1 dose to take now",
	career: "2 follow-ups due",
	food: "Lunch at 12:00",
	finance: "123",
};
const base = {
	now: 600,
	enabled,
	status,
	steps: priorities("day", enabled, status),
	locked: false,
	hideMoney: false,
	later: [],
	briefed: false,
	closed: false,
};
test("urgent live items and the running task explain their order without duplicates", () => {
	const activity = { id: "run", state: "running" as const, elapsed: 0, changedAt: 1, reason: "" };
	const agenda = [
		item("run", "workout", 500, { activity }),
		item("snack", "food", 600),
		item("work", "career", 600),
	];
	const choices = livePriorities({ ...base, agenda });
	expect(choices.map((c) => c.id)).toEqual(["health-now", "follow-ups", "block-run"]);
	expect(choices[2]?.reason).toContain("Timer running");
	expect(
		livePriorities({
			...base,
			agenda: agenda.map((a) => (a.id === "run" ? Object.assign({}, a, { done: true }) : a)),
		})[2]?.id,
	).toBe("block-snack");
});
test("private, disabled and hidden money entries do not leak titles or status", () => {
	const agenda = [item("salary", "finance", 600), item("prayer", "faith", 600)];
	expect(livePriorities({ ...base, locked: true, agenda }).map((c) => c.module)).toEqual([
		"career",
		"food",
	]);
	expect(JSON.stringify(livePriorities({ ...base, hideMoney: true, agenda }))).not.toContain(
		"salary",
	);
});
test("deferred, completed, skipped and blocked tasks do not return as generic suggestions", () => {
	const agenda = [
		item("breakfast", "food", 590, { done: true }),
		item("a", "daily-life", 600),
		item("b", "workout", 630, { after: "a" }),
		item("c", "career", 610, {
			activity: { id: "c", state: "skipped", changedAt: 1, elapsed: 0, reason: "" },
		}),
	];
	expect(
		livePriorities({
			...base,
			status: {},
			steps: priorities("day", enabled, {}),
			later: ["a"],
			agenda,
		}),
	).toEqual([]);
});
test("deadline outranks a future block, completed brief stays off Home", () => {
	const agenda = [item("food", "food", 615), item("submit", "career", 630, { deadline: 660 })];
	const choices = livePriorities({
		...base,
		status: {},
		steps: priorities("morning", enabled, {}),
		briefed: true,
		agenda,
	});
	expect(choices.map((c) => c.id)).toEqual(["block-submit", "block-food"]);
});
