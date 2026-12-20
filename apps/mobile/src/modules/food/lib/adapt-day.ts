import { SLOT_LABELS, type PlanDay, type Slot, type RecipeState } from "./food-model";
import type { Recipe } from "./recipes";

export function terms(value: string) {
	return [
		...new Set(
			value
				.toLowerCase()
				.split(/[,\n]/)
				.map((word) => word.trim())
				.filter(Boolean),
		),
	];
}
export function adaptDay(input: {
	day: PlanDay;
	slots: readonly Slot[];
	locked: readonly Slot[];
	recipes: readonly Recipe[];
	states: readonly RecipeState[];
	pantry: string[];
	avoid: string[];
	cap: number | null;
	seed: number;
}) {
	const { day, slots, locked, recipes, states, pantry, avoid, cap, seed } = input;
	const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
	const meals = day.meals.filter(
		(meal) => locked.includes(meal.slot) || !slots.includes(meal.slot),
	);
	const notes: string[] = [];
	const warnings: string[] = [];
	let cost = 0;
	for (const meal of meals) {
		const recipe = byId.get(meal.recipeId);
		if (cap !== null && !recipe?.cost)
			warnings.push("A kept meal has no cost. Add its price to check the cap.");
		cost += (recipe?.cost ?? 0) * meal.portions;
	}
	const candidates = recipes
		.filter((recipe) => {
			if (recipe.kcal <= 0 || (cap !== null && recipe.cost <= 0)) return false;
			if (avoid.length && !recipe.ingredients.length) return false;
			const text = [
				recipe.name,
				...recipe.ingredients.map((i) => i.name),
				...recipe.steps.map((step) => step.text),
				recipe.note ?? "",
			]
				.join(" ")
				.toLowerCase();
			return !avoid.some((term) => text.includes(term));
		})
		.map((recipe) => {
			const checked = new Set(states.find((s) => s.id === recipe.id)?.atHome ?? []);
			const missing = recipe.ingredients.filter(
				(item, index) => !checked.has(index) && !pantry.includes(item.name.trim().toLowerCase()),
			);
			return {
				recipe,
				missing,
				score: recipe.ingredients.length ? missing.length / recipe.ingredients.length : 2,
			};
		});
	const groups = slots
		.filter((slot) => !locked.includes(slot))
		.map((slot) => {
			const choices = candidates.filter((item) => item.recipe.slots.includes(slot));
			return {
				slot,
				choices,
				minimum: choices.reduce((min, item) => Math.min(min, item.recipe.cost), Infinity),
			};
		});
	const used = new Set(meals.map((meal) => meal.recipeId));
	for (const [index, group] of groups.entries()) {
		const { slot, choices } = group;
		const reserve = groups
			.slice(index + 1)
			.reduce((sum, g) => sum + (Number.isFinite(g.minimum) ? g.minimum : 0), 0);
		const eligible = choices
			.filter((item) => cap === null || cost + item.recipe.cost + reserve <= cap)
			.sort(
				(a, b) =>
					Number(used.has(a.recipe.id)) - Number(used.has(b.recipe.id)) ||
					a.score - b.score ||
					a.recipe.cost - b.recipe.cost ||
					a.recipe.name.localeCompare(b.recipe.name),
			);
		const pick = eligible[seed % eligible.length];
		if (!pick) {
			warnings.push(
				`${SLOT_LABELS[slot]} · ${choices.length ? "over the daily cap" : "no matching recipe with the required details"}`,
			);
			continue;
		}
		const { recipe, missing } = pick;
		cost += recipe.cost;
		used.add(recipe.id);
		meals.push({ slot, recipeId: recipe.id, portions: 1 });
		const old = day.meals.find((item) => item.slot === slot);
		const before = old ? byId.get(old.recipeId)?.name : null;
		notes.push(
			`${SLOT_LABELS[slot]} · ${before && before !== recipe.name ? before + " → " : ""}${recipe.name} · ${recipe.cost || "unknown cost"}`,
		);
		notes.push(
			!recipe.ingredients.length
				? "Ingredients missing"
				: missing.length
					? "Need " + missing.map((item) => item.name).join(", ")
					: "All ingredients marked at home",
		);
	}
	if (!groups.length) warnings.push("No remaining meals selected.");
	if (cap !== null && cost > cap) warnings.push("Kept meals exceed this cap.");
	return { day: { day: day.day, meals }, cost, warnings, notes };
}
