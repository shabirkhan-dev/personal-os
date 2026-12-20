import type { CatalogExercise } from "../exercise-guide";
import { freestyle } from "../starters";
import type { Sport } from "../training-model";
import type { ProgramDef, ProgramItem } from "./program-model";

export function routineItem(item: CatalogExercise): ProgramItem {
	const timed = item.unit === "min";
	return {
		kind: "exercise",
		exercise: item.id,
		sets: timed ? 1 : 3,
		range: timed ? [10, 10] : item.unit === "s" ? [30, 45] : [8, 12],
		restS: timed ? 0 : 60,
	};
}

/** A reusable session stays editable with the existing program builder. No schedule is activated. */
export function routineProgram(
	id: string,
	title: string,
	items: readonly CatalogExercise[],
	sport: Sport,
	now: Date,
): ProgramDef {
	const session = freestyle(id, items, sport);
	return {
		id,
		title,
		goal: "",
		summary: "",
		kind: "hybrid",
		weeks: 4,
		level: "beginner",
		sports: [sport],
		equipment: [...new Set(items.flatMap((item) => item.equipment))],
		photo: sport,
		sessions: [
			{
				key: "routine",
				title: title.slice(0, 40),
				sport,
				focus: "full",
				minutes: Math.max(10, session.minutes),
				effort: session.effort,
				items: items.map(routineItem),
			},
		],
		schedule: {},
		deloadEvery: null,
		testWeeks: false,
		source: "custom",
		createdAt: now.toISOString(),
	};
}
