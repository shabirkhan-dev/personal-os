import { routineProgram } from "./programs/routine";
import { parseProgram } from "./programs/program-model";
import { describe, expect, test } from "bun:test";
import { sleepReadings, stepsReading } from "@/modules/health/lib/health-sync-map";
import { templatePrompt } from "@/modules/templates/lib/template-formats";
import { parseSavedExercise } from "./exercise-guide";
import { parseDrawing } from "./illustration";
import { QUICK, parseTemplate, templateById } from "./library";
import { timedSeconds } from "./live-math";
import { freestyle, STARTERS } from "./starters";
import { readiness } from "./stats";
import { trainingHealth } from "./training-health";
import { buildWeek, sessionFor, weekCount, weekDays } from "./training-math";
import { defaultSettings, parseSession, parseSettings } from "./training-model";

const now = new Date("2026-10-14T11:00:00");
const week = weekDays(now);
const today = "2026-10-14";
const settings = { ...defaultSettings(), setUp: true, starterWeek: true };
describe("hybrid training", () => {
	test("every quick start has a recoverable session and unique id", () => {
		expect(new Set(QUICK.map((item) => item.id)).size).toBe(QUICK.length);
		for (const routine of QUICK) {
			expect(templateById(routine.id)).toEqual(routine);
			expect(parseTemplate(JSON.parse(JSON.stringify(routine)))?.exercises).toEqual(
				routine.exercises,
			);
		}
	});
	test("weekly choice survives reload and first week leaves prior days alone", () => {
		expect(parseSettings(settings)?.starterWeek).toBe(true);
		for (let daysPerWeek = 1; daysPerWeek <= 7; daysPerWeek++) {
			const slots = buildWeek({ ...settings, daysPerWeek }, week);
			expect(slots.filter((x) => x.template).length).toBe(daysPerWeek);
		}
		const first = buildWeek({ ...settings, daysPerWeek: 3 }, week, today);
		expect(first.slice(0, 2).every((item) => !item.template)).toBe(true);
		expect(
			first.flatMap((item) => (item.template ? [templateById(item.template)?.sport] : [])),
		).toEqual(settings.sports);
	});
	test("a run cannot complete boxing or inflate the weekly goal", () => {
		const slot = { day: today, template: "shadow-boxing", movedFrom: null };
		const run = parseSession({
			id: "run",
			sport: "running",
			startedAt: now.toISOString(),
			durationMin: 15,
		});
		const box = parseSession({
			id: "box",
			sport: "boxing",
			startedAt: now.toISOString(),
			durationMin: 22,
		});
		if (!run || !box) throw new Error("Missing session");
		expect(sessionFor(slot, [run])).toBeNull();
		expect(sessionFor(slot, [run, box])?.id).toBe("box");
		expect(weekCount({ id: "week", slots: [slot], createdAt: "" }, [run, box, box], week)).toEqual({
			done: 1,
			goal: 1,
		});
		expect(sessionFor({ ...slot, template: "a:team" }, [{ ...run, activity: "team" }])?.id).toBe(
			"run",
		);
		expect(
			readiness({
				now,
				sleptMinutes: null,
				sessions: [{ ...box, startedAt: "2025-10-14T08:00:00Z", feel: "easy" }],
			}),
		).toEqual(readiness({ now, sleptMinutes: null, sessions: [] }));
	});
	test("watch sleep wins over Daily Life without adding duplicate readings", () => {
		const steps = stepsReading("health-connect", today, 1234);
		if (!steps) throw new Error("steps");
		const end = new Date(today + "T07:00:00").getTime();
		const nights = sleepReadings(
			"health-connect",
			[7, 4].map((h) => ({
				start: new Date(end - h * 3600000).toISOString(),
				end: new Date(end).toISOString(),
			})),
		);
		expect(trainingHealth([steps, steps, ...nights], today, 300)).toMatchObject({
			steps: 1234,
			sleptMinutes: 420,
			sleepSource: "health-connect",
		});
		expect(trainingHealth([steps, ...nights], "2026-10-15", 300)).toMatchObject({
			steps: null,
			sleptMinutes: 300,
			sleepSource: "daily",
		});
	});
	test("program and exercise prompts support offline drawings and mixed media", () => {
		for (const kind of ["programs", "exercises"] as const)
			expect(templatePrompt(kind, "")).toContain("media.drawing");
		const drawing = [[10, 30, 40, 60, 80, 20]];
		const media = {
			drawing,
			image: "https://example.com/p.png",
			video: "https://drive.google.com/file/d/abcd1234567/view",
		};
		const item = parseSavedExercise({
			id: "a",
			name: "Pivot",
			category: "Footwork",
			unit: "s",
			media,
		});
		expect(item).toMatchObject({ category: "Footwork", media });
		for (const bad of [
			[],
			[[0, 1, 2]],
			[[1, 2, 3, 101]],
			[[1, 2, 3, "4"]],
			Array.from({ length: 17 }, () => [0, 1, 2, 3]),
			[Array(50).fill(1)],
			"<svg/>",
		])
			expect(parseDrawing(bad)).toBeUndefined();
		if (!item) throw new Error("missing pivot");
		const run = STARTERS.find((x) => x.id === "starter-run");
		if (!run) throw new Error("missing run");
		const custom = freestyle("free-test", [item, run], "boxing");
		const saved = routineProgram("routine", "Footwork", [item, run], "boxing", now);
		expect(
			parseProgram(saved, (id) => id === "a" || id === run.id)?.sessions[0]?.items.map(
				(x) => x.exercise,
			),
		).toEqual(["a", run.id]);
		expect(custom.rounds).toBeUndefined();
		expect(parseTemplate(custom)?.exercises.map((x) => x.name)).toEqual(["Pivot", "Easy run"]);
		expect(timedSeconds(custom.exercises[1]!, 6)).toBe(360);
	});
});
