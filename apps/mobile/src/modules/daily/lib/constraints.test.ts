/// <reference types="bun" />
import { expect, test } from "bun:test";
import { createsCycle, orderWarnings } from "./constraints";
import { freeGaps } from "./daily-math";
import { defaultSettings, parsePlan, type Block } from "./daily-model";
import { propose, collisions } from "./replan";

const settings = defaultSettings();
const task = (id: string, minutes: number, attrs: Partial<Block> = {}) => ({
	id,
	minutes,
	length: 30,
	detail: "",
	module: "daily-life" as const,
	title: id,
	done: false,
	...attrs,
});
const first = task("train", 480, { recovery: 10 });
const second = task("gym", 510, { preparation: 15, after: "train", priority: "Essential" });
test("preparation and recovery count against gaps and take precedence over priority", () => {
	const rows = [first, second];
	expect(collisions(rows, [])).toHaveLength(1);
	expect(orderWarnings(rows)).toHaveLength(1);
	const moved = propose(rows, rows, [], settings, 600, "Catch up");
	expect(moved.blocks.map((b) => b.minutes)).toEqual([600, 655]);
	expect(collisions(moved.blocks, [])).toEqual([]);
	expect(freeGaps(moved.blocks, settings, 1)).toEqual([
		{ from: 330, to: 600 },
		{ from: 685, to: 1320 },
	]);
});
test("Later respects fixed dependent blocks and buffers before appointments", () => {
	const rows = [first, task("gym", 540, { fixed: true, after: "train", preparation: 10 })];
	expect(propose(rows, rows, [], settings, 480, "Catch up", "train").changes).toHaveLength(0);
	const solo = [task("solo", 480, { preparation: 10, recovery: 15 })];
	expect(
		propose(solo, solo, [task("doctor", 640)], settings, 600, "Catch up").blocks[0]?.minutes,
	).toBe(680);
});
test("broken chains and cycles stay visible without hanging", () => {
	const cycle = [{ ...first, after: "gym" }, second];
	expect(createsCycle(cycle, "gym", "train")).toBe(true);
	expect(propose(cycle, cycle, [], settings, 600, "Busy").unresolved).toHaveLength(2);
	expect(propose([second], [second], [], settings, 600, "Busy").changes).toHaveLength(0);
	expect(orderWarnings([second])).toHaveLength(1);
});
test("daily plan parser bounds buffers and restores task links", () => {
	const parsed = parsePlan({
		id: "2026-12-19",
		blocks: [{ ...second, preparation: -5, recovery: 999 }],
	});
	expect(parsed?.blocks[0]).toMatchObject({ after: "train", recovery: 180 });
	expect(parsed?.blocks[0]?.preparation).toBeUndefined();
});
