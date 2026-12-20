import { canDo, type CatalogExercise, type Equipment } from "./exercise-guide";
import type { Exercise } from "./library";
import { asNumber, isRecord } from "@/lib/storage/parse";

export type SetDraft = { value: number; kg: number; start: number | null };
export function parseDraft(raw: unknown): SetDraft | null {
	if (!isRecord(raw)) return null;
	const value = asNumber(raw.value, -1);
	const kg = asNumber(raw.kg, -1);
	const start = asNumber(raw.start, 0);
	return value < 0 || kg < 0 ? null : { value, kg, start: start > 0 ? start : null };
}

/** Only offer same-pattern, same-unit, unloaded swaps at or below the current level. */
export function equipmentSwap(
	exercise: Exercise,
	catalog: readonly CatalogExercise[],
	gear: readonly Equipment[],
) {
	const source = catalog.find((item) => item.name === exercise.name);
	if (!source || canDo(source, gear)) return null;
	const option = catalog
		.filter(
			(item) =>
				item.pattern === source.pattern &&
				item.unit === exercise.unit &&
				item.level <= source.level &&
				!item.weighted &&
				!!item.each === !!exercise.each &&
				canDo(item, gear),
		)
		.sort((a, b) => b.level - a.level)[0];
	return { missing: source.equipment.filter((item) => !gear.includes(item)), option };
}

export function adjustExercise(exercise: Exercise, option?: CatalogExercise): Exercise {
	const { progress: _progress, kg: _kg, weighted: _weighted, ...base } = exercise;
	if (option)
		return {
			...base,
			name: option.name,
			photo: option.photo,
			note: option.cues[0],
			target: exercise.target === null ? null : Math.max(1, Math.floor(exercise.target * 0.8)),
		};
	return {
		...base,
		sets: Math.max(1, exercise.sets - 1),
		restS: exercise.restS + 30,
		...(exercise.weighted ? { weighted: true, kg: exercise.kg ?? null } : {}),
	};
}
