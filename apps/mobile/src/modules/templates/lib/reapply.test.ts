/// <reference types="bun" />
import { test, expect } from "bun:test";
import { identity, distinct, selectedLimits } from "./reapply";
test("deduplicate by normalized name within a routine", () => {
	const names = [
		["am", "SPF  50"],
		["am", " spf 50 "],
		["pm", "SPF 50"],
	];
	expect(distinct(names, (row) => identity(...row))).toEqual([names[0]!, names[2]!]);
});
test("preserve unselected limits and reapply without drift", () => {
	const selected = ["line-food"];
	const apply = (old: Record<string, number>) =>
		selectedLimits(old, { food: 70, other: 0, travel: 90 }, selected);
	const updated = apply({ food: 50, other: 50, travel: 50 });
	expect(updated).toEqual({ food: 70, other: 50, travel: 50 });
	expect(apply(updated)).toEqual(updated);
});
