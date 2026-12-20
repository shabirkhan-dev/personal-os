import { describe, expect, it } from "bun:test";
import type { Exercise } from "./library";
import { logsSets, secondsLeft, timedSeconds, togglePause } from "./live-math";

const exercise = (overrides: Partial<Exercise>): Exercise => ({
	name: "Plank",
	photo: "push-ups",
	sets: 3,
	target: 45,
	unit: "s",
	restS: 45,
	note: "Core finisher",
	...overrides,
});

type Pausable = { pausedAtMs: number | null; pausedMs: number; restUntilMs: number | null };

describe("togglePause", () => {
	const running: Pausable = { pausedAtMs: null, pausedMs: 1_000, restUntilMs: 50_000 };

	it("pauses at the current time", () => {
		expect(togglePause(running, 20_000)).toEqual({ ...running, pausedAtMs: 20_000 });
	});

	it("resumes, adding the pause and pushing the rest timer back by it", () => {
		const paused: Pausable = { ...running, pausedAtMs: 20_000 };
		expect(togglePause(paused, 35_000)).toEqual({
			pausedAtMs: null,
			pausedMs: 16_000,
			restUntilMs: 65_000,
		});
	});

	it("leaves a missing rest timer alone", () => {
		const paused: Pausable = { pausedAtMs: 10_000, pausedMs: 0, restUntilMs: null };
		expect(togglePause(paused, 12_000).restUntilMs).toBeNull();
	});
});

describe("timed blocks", () => {
	it("times a hold for the seconds aimed at and a block for its minutes", () => {
		expect(timedSeconds(exercise({}), 40)).toBe(40);
		expect(timedSeconds(exercise({ unit: "min", target: 5 }), 5)).toBe(300);
		expect(timedSeconds(exercise({ unit: "reps", target: 8 }), 8)).toBeNull();
	});

	it("counts down in whole seconds and stops at zero", () => {
		expect(secondsLeft(0, 30, 0)).toBe(30);
		expect(secondsLeft(0, 30, 29_100)).toBe(1);
		expect(secondsLeft(0, 30, 31_000)).toBe(0);
	});

	it("logs sets for reps and holds but not for timed blocks", () => {
		expect(logsSets(exercise({}))).toBe(true);
		expect(logsSets(exercise({ unit: "reps" }))).toBe(true);
		expect(logsSets(exercise({ unit: "min" }))).toBe(false);
	});
});

import { adjustExercise, equipmentSwap, parseDraft } from "./recovery";
import type { CatalogExercise } from "./exercise-guide";
it("an interrupted timed set preserves its load and remaining duration during pause", () => {
	const draft = parseDraft(JSON.parse(JSON.stringify({ start: 1000, kg: 5, value: 45 })));
	const paused = togglePause({ pausedAtMs: null, pausedMs: 0, restUntilMs: null, draft }, 11000);
	const resumed = togglePause(paused, 41000);
	expect(resumed.draft).toEqual({ start: 31000, value: 45, kg: 5 });
	expect(secondsLeft(resumed.draft!.start!, 45, 41000)).toBe(35);
	expect(parseDraft({ kg: -2, value: 3 })).toBeNull();
});
it("lighter work reduces sets, adds rest and leaves the source program alone", () => {
	const original = exercise({ progress: { step: 1, key: "x", range: [5, 10], chainLength: 3 } });
	expect(adjustExercise(original)).toMatchObject({ sets: 2, restS: 75 });
	expect(adjustExercise(original).progress).toBeUndefined();
	expect(original.progress?.step).toBe(1);
});
it("equipment swaps match pattern and timing and cannot increase difficulty", () => {
	const source: CatalogExercise = {
		id: "x",
		name: "Plank",
		level: 3,
		equipment: ["band"],
		pattern: "core",
		unit: "s",
		cues: ["Brace", "", ""],
		photo: "",
	};
	const swap = { ...source, id: "y", name: "Floor plank", level: 2, equipment: [] };
	const catalog = [source, { ...swap, level: 5, name: "Hard" }, swap];
	expect(equipmentSwap(exercise({}), catalog, [])?.option?.name).toBe("Floor plank");
	expect(equipmentSwap(exercise({}), catalog, ["band"])).toBeNull();
	expect(adjustExercise(exercise({}), swap)).toMatchObject({ name: swap.name, target: 36 });
});
