/// <reference types="bun" />
import { test, expect } from "bun:test";
import { practiceGap, afterInterview } from "./practice";
import type { SkillPlan, Application } from "./career-model";
const plan: SkillPlan = {
	id: "plan",
	title: "Web",
	startedOn: "2026-01-01",
	weeks: [
		{
			title: "UI",
			goal: "",
			days: [
				{ title: "React", detail: "State" },
				{ title: "React Native", detail: "Lists" },
			],
		},
	],
};
const app = { role: "React Native", notes: "", stage: "applied" } as const;
test("pick the strongest unfinished match and suppress closed roles", () => {
	expect(practiceGap(app, plan, [])?.day).toBe(2);
	expect(
		practiceGap(app, plan, [
			{ id: "x", week: 0, day: 1, minutes: 30, status: "done", date: "2026-01-02" },
		])?.day,
	).toBe(1);
	expect(practiceGap({ ...app, stage: "closed" }, plan, [])).toBeNull();
	expect(practiceGap({ ...app, role: "Reactive" }, plan, [])).toBeNull();
});
test("follow up only after the round ends and until recorded", () => {
	const at = "2026-01-01T10:00:00Z";
	const round: Pick<Application, "stage" | "interview" | "events"> = {
		stage: "interview",
		interview: { at, minutes: 30, round: "", interviewers: 1 },
		events: [],
	};
	const end = new Date("2026-01-01T10:30:00Z");
	expect(afterInterview(round, new Date(at))).toBeFalse();
	expect(afterInterview(round, end)).toBeTrue();
	round.events.push({ kind: "nudged", note: "", at: end.toISOString() });
	expect(afterInterview(round, end)).toBeFalse();
});
