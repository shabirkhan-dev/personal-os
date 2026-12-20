/// <reference types="bun" />
import { expect, test } from "bun:test";
import { defaultSettings, type Block } from "./daily-model";
import { contextFor, type Adjustment } from "./modes";
import { propose } from "./replan";
const task = {
	id: "a",
	title: "Block",
	minutes: 360,
	detail: "",
	module: "daily-life" as const,
	length: 60,
	minimumLength: 20,
	done: false,
};
function run(mode: Adjustment, attrs: Partial<Block> = {}, from = "06:00", to = "08:00") {
	const rows = [{ ...task, ...attrs }];
	return propose(
		rows,
		rows,
		[],
		defaultSettings(),
		360,
		mode,
		undefined,
		contextFor(mode, { from, to, place: "Home" }),
	);
}
test("travel and exams reserve a window, Ramadan applies only to flexible food", () => {
	expect(run("Travel").blocks[0]?.minutes).toBe(480);
	expect(run("Exam").blocks[0]).toMatchObject({ minutes: 480, length: 20 });
	expect(run("Ramadan", { module: "food" }).blocks[0]?.minutes).toBe(480);
	expect(run("Ramadan").changes).toEqual([]);
	expect(run("Travel", { fixed: true }).unresolved).toHaveLength(1);
});
test("custom window bounds include buffers and reject reversed times", () => {
	expect(run("Custom", { preparation: 10 }, "09:00", "10:00").blocks[0]).toMatchObject({
		minutes: 550,
		length: 50,
	});
	expect(run("Custom", {}, "19:00", "10:00").unresolved).toHaveLength(1);
});
test("location and energy mismatches are flagged for review", () => {
	expect(run("Low energy", { demand: "High" }).unresolved).toHaveLength(1);
	expect(run("Busy", { place: "office" }).changes).toEqual([]);
	expect(run("Busy", { place: "home" }).blocks[0]?.length).toBe(20);
});
test("weekend, recovery and sick previews differ", () => {
	expect(run("Weekend").blocks[0]?.minutes).toBe(390);
	expect(run("Recovery").blocks[0]).toMatchObject({ length: 20, recovery: 15 });
	expect(run("Sick").unresolved).toHaveLength(1);
	expect(run("Sick", { priority: "Essential" }).blocks[0]?.length).toBe(20);
});
