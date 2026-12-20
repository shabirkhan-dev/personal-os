/// <reference types="bun" />
import { test, expect } from "bun:test";
import { adaptDay, terms } from "./adapt-day";
import type { Recipe } from "./recipes";
import type { Slot } from "./food-model";

const recipe = (name: string, slot: Slot, cost: number): Recipe => ({
	id: name,
	name,
	slots: [slot],
	cost,
	ingredients: [{ name, amount: "1" }],
	steps: [],
	uses: [],
	tags: [],
	kind: "",
	minutes: 10,
	serves: 1,
	kcal: 100,
	carbs: 2,
	fat: 2,
	protein: 1,
});
const base: Parameters<typeof adaptDay>[0] = {
	day: { day: "2026-12-19", meals: [] },
	slots: ["breakfast", "lunch"],
	locked: [],
	recipes: [
		recipe("Egg", "breakfast", 50),
		recipe("Oats", "breakfast", 20),
		recipe("Rice", "lunch", 40),
	],
	states: [],
	pantry: terms(" Egg, egg "),
	avoid: [],
	cap: null,
	seed: 0,
};
test("prefers pantry stock but reserves the cheapest remaining meal under a cap", () => {
	expect(adaptDay(base).day.meals[0]?.recipeId).toBe("Egg");
	const result = adaptDay({ ...base, cap: 60 });
	expect(result.cost).toBe(60);
	expect(result.day.meals[0]?.recipeId).toBe("Oats");
	expect(adaptDay({ ...base, cap: 59 }).warnings.length).toBeGreaterThan(0);
});
test("exclude matched words, unlisted ingredients and unknown prices", () => {
	const unknown = { ...recipe("Toast", "breakfast", 10), ingredients: [] };
	const result = adaptDay({
		...base,
		cap: 150,
		recipes: [unknown, ...base.recipes, recipe("Jam", "breakfast", 0)],
		avoid: terms("EGG,oats"),
	});
	expect(result.warnings[0]).toContain("Breakfast");
	expect(result.day.meals.map((m) => m.recipeId)).toEqual(["Rice"]);
});
test("keeps eaten slots and their portion costs, uses at-home ticks", () => {
	const meal = { slot: "breakfast" as const, recipeId: "Egg", portions: 2 };
	const result = adaptDay({
		...base,
		day: { day: base.day.day, meals: [meal] },
		locked: ["breakfast"],
		states: [{ id: "Rice", saved: false, atHome: [0] }],
	});
	expect(result.cost).toBe(140);
	expect(result.day.meals[0]).toEqual(meal);
	expect(result.notes).toContain("All ingredients marked at home");
});
