import type { CatalogExercise, Equipment, ExerciseUnit, Pattern } from "./exercise-guide";
import type { Exercise, Template } from "./library";
import type { Sport } from "./training-model";

function starter(
	id: string,
	name: string,
	pattern: Pattern,
	cues: CatalogExercise["cues"],
	unit: ExerciseUnit = "reps",
	gear?: Equipment,
	level = 2,
	each = false,
): CatalogExercise {
	return {
		id: "starter-" + id,
		name,
		pattern,
		level,
		unit,
		cues,
		photo: pattern,
		equipment: gear ? [gear] : [],
		weighted: gear === "gym",
		each,
	};
}

export const STARTERS = [
	starter("push", "Push-ups", "push", [
		"Hands just outside shoulders",
		"Keep hips in line",
		"Press the floor away",
	]),
	starter(
		"wall",
		"Wall push-ups",
		"push",
		["Hands at chest height", "Step back a little", "Bend elbows and press away"],
		"reps",
		undefined,
		1,
	),
	starter("squat", "Bodyweight squats", "squat", [
		"Plant the whole foot",
		"Track knees over toes",
		"Stand tall",
	]),
	starter(
		"plank",
		"Plank",
		"core",
		["Elbows below shoulders", "Brace your middle", "Keep breathing"],
		"s",
	),
	starter(
		"lunge",
		"Reverse lunges",
		"lunge",
		["Step straight back", "Keep the front heel down", "Drive up through the front foot"],
		"reps",
		undefined,
		2,
		true,
	),
	starter("bridge", "Glute bridges", "hinge", [
		"Lie down with knees bent",
		"Press through heels",
		"Lift hips without arching",
	]),
	starter(
		"pull",
		"Pull-ups",
		"pull",
		["Start with a secure grip", "Pull elbows down", "Lower under control"],
		"reps",
		"pull-up-bar",
		5,
	),
	starter(
		"hang",
		"Dead hang",
		"pull",
		["Use a secure bar", "Keep a comfortable grip", "Step down gently"],
		"s",
		"pull-up-bar",
	),
	starter(
		"dip",
		"Parallel bar dips",
		"dip",
		["Support yourself on straight arms", "Lower to a comfortable depth", "Press back up"],
		"reps",
		"dip-bars",
		5,
	),
	starter(
		"row",
		"Ring rows",
		"row",
		["Lean back on secure rings", "Hold a straight line", "Pull rings to ribs"],
		"reps",
		"rings",
		3,
	),
	starter(
		"press",
		"Dumbbell floor press",
		"push",
		["Lie down with feet planted", "Keep wrists above elbows", "Press up and lower slowly"],
		"reps",
		"gym",
	),
	starter(
		"goblet",
		"Goblet squats",
		"squat",
		["Hold the load close to your chest", "Sit between your hips", "Push through both feet"],
		"reps",
		"gym",
	),
	starter(
		"dbrow",
		"Dumbbell rows",
		"row",
		["Brace on a bench", "Pull towards your hip", "Avoid twisting"],
		"reps",
		"gym",
		3,
		true,
	),
	starter(
		"deadlift",
		"Romanian deadlift",
		"hinge",
		["Soften your knees", "Push hips back with the load close", "Stand tall without leaning back"],
		"reps",
		"gym",
		4,
	),
	starter(
		"ohp",
		"Overhead press",
		"vertical-push",
		["Brace before pressing", "Keep wrists stacked", "Lower to shoulder height"],
		"reps",
		"gym",
		3,
	),
	starter(
		"run",
		"Easy run",
		"run",
		["Start slowly", "Use short comfortable strides", "Keep a conversational pace"],
		"min",
	),
	starter(
		"walk",
		"Brisk walk",
		"run",
		["Look ahead", "Relax your shoulders", "Let arms swing naturally"],
		"min",
	),
	starter(
		"box",
		"Shadow boxing",
		"boxing",
		["Keep a balanced stance", "Exhale on each punch", "Return hands to guard"],
		"min",
	),
	starter(
		"jab",
		"Jab and cross",
		"boxing",
		["Keep the rear hand up on the jab", "Rotate through the cross", "Reset your stance"],
		"s",
	),
	starter(
		"rope",
		"Jump rope",
		"conditioning",
		["Turn from the wrists", "Jump just clear of the rope", "Land softly"],
		"s",
		"jump-rope",
	),
	starter(
		"step",
		"Step jacks",
		"conditioning",
		["Step out sideways", "Raise arms comfortably", "Return and alternate"],
		"s",
	),
	starter("cat", "Cat and cow", "mobility", [
		"Start on hands and knees",
		"Round your back slowly",
		"Reverse gently as you inhale",
	]),
	starter(
		"child",
		"Child’s pose",
		"mobility",
		["Kneel comfortably", "Ease hips back", "Reach forward and breathe"],
		"s",
	),
	starter(
		"swim",
		"Easy freestyle",
		"conditioning",
		["Swim in a supervised pool", "Exhale underwater", "Rest at the wall as needed"],
		"min",
	),
	starter(
		"bike",
		"Easy spin",
		"conditioning",
		["Set a comfortable saddle height", "Choose low resistance", "Keep a smooth cadence"],
		"min",
	),
];

export function quickExercise(item: CatalogExercise): Exercise {
	const timed = item.unit === "min";
	return {
		name: item.name,
		photo: item.photo,
		sets: timed ? 1 : 3,
		target: timed ? 10 : item.unit === "s" ? 30 : 8,
		restS: timed ? 0 : 60,
		unit: item.unit,
		each: item.each,
		weighted: item.weighted,
		note: item.cues[0],
	};
}

function routine(sport: Sport, title: string, minutes: number, ...ids: string[]): Template {
	const exercises = ids.map((id) => {
		const move = STARTERS.find((item) => item.id === "starter-" + id);
		if (!move) throw new Error("Unknown starter " + id);
		const exercise = quickExercise(move);
		if (move.unit === "min") exercise.target = minutes;
		return exercise;
	});
	return {
		id: "quick-" + sport,
		title,
		sport,
		minutes,
		effort: 5,
		short: minutes + " min",
		exercises,
		photo: sport,
		hero: sport,
	};
}

export const ROUTINES = [
	routine("calisthenics", "Bodyweight circuit", 15, "squat", "push", "lunge", "plank"),
	routine("gym", "Dumbbell strength", 20, "goblet", "press", "dbrow"),
	routine("running", "Easy run", 20, "run"),
	routine("swimming", "Pool session", 15, "swim"),
	routine("yoga", "Gentle mobility", 8, "cat", "child"),
	routine("walk", "Brisk walk", 15, "walk"),
	routine("cycle", "Easy spin", 20, "bike"),
	routine("other", "Quick conditioning", 10, "step", "squat", "plank"),
];

export function freestyle(id: string, items: readonly CatalogExercise[], sport: Sport): Template {
	const exercises = items.map(quickExercise);
	const minutes = exercises.reduce(
		(total, x) => total + (x.unit === "min" ? (x.target ?? 10) : 4),
		0,
	);
	return {
		id,
		title:
			items.length === 1
				? (items[0]?.name ?? "Freestyle")
				: "Freestyle · " + items.length + " exercises",
		sport,
		minutes,
		effort: 5,
		short: minutes + " min",
		exercises,
		photo: sport,
		hero: sport,
	};
}
