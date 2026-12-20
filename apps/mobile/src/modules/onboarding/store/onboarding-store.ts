import { create } from "zustand";
import type { Birthday } from "../lib/insights";
import {
	type ConnectionId,
	type Gender,
	type GoalId,
	goalModule,
	type HeightUnit,
	MAX_GOALS,
	type ModuleId,
	type ReminderId,
	type StartPath,
	type WeightUnit,
	type WorkStyle,
} from "../lib/options";
import type { IntroAnswers } from "../lib/parse-intro";

export type OnboardingAnswers = {
	path: StartPath;
	name: string;
	gender: Gender | null;
	birthday: Birthday;
	heightCm: number;
	weightKg: number;
	heightUnit: HeightUnit;
	weightUnit: WeightUnit;
	wakeMinutes: number;
	bedMinutes: number;
	workStartMinutes: number;
	workEndMinutes: number;
	/** Monday-first, 7 entries. */
	workdays: boolean[];
	workStyle: WorkStyle;
	/** Ordered by priority, at most three. */
	goals: GoalId[];
	modules: ModuleId[];
	connections: Record<ConnectionId, boolean>;
	appleHealth: boolean;
	heyOs: boolean;
	reminders: Record<ReminderId, boolean>;
	completed: boolean;
};

type OnboardingActions = {
	manualModules: boolean;
	set: <K extends keyof OnboardingAnswers>(key: K, value: OnboardingAnswers[K]) => void;
	/** Adds a goal at the next rank or removes it and closes the gap. */
	toggleGoal: (goal: GoalId) => void;
	toggleModule: (moduleId: ModuleId) => void;
	toggleWorkday: (index: number) => void;
	toggleConnection: (connection: ConnectionId) => void;
	toggleReminder: (reminder: ReminderId) => void;
	/** Applies the facts understood from the "Just talk" introduction. */
	applyIntro: (answers: IntroAnswers) => void;

	complete: () => void;
	reset: () => void;
};

export const initialAnswers: OnboardingAnswers = {
	path: "talk",
	name: "",
	gender: null,
	birthday: { day: 12, month: 3, year: 1998 },
	heightCm: 175,
	weightKg: 72,
	heightUnit: "cm",
	weightUnit: "kg",
	wakeMinutes: 6 * 60 + 30,
	bedMinutes: 23 * 60,
	workStartMinutes: 9 * 60,
	workEndMinutes: 18 * 60,
	workdays: [true, true, true, true, true, false, false],
	workStyle: "hybrid",
	goals: [],
	modules: ["daily-life"],
	connections: { calendar: false, smartwatch: false, "bank-sms": false, microphone: false },
	appleHealth: false,
	heyOs: false,
	reminders: {
		"morning-plan": true,
		"evening-check-in": true,
		"workout-nudge": false,
		"bill-reminders": false,
	},
	completed: false,
};

export function modulesForGoals(goals: readonly GoalId[]): ModuleId[] {
	const modules: ModuleId[] = ["daily-life"];
	for (const goal of goals) {
		const moduleId = goalModule[goal];
		if (moduleId && !modules.includes(moduleId)) modules.push(moduleId);
	}
	return modules;
}

export function toggleRankedGoal(goals: GoalId[], goal: GoalId) {
	if (goals.includes(goal)) return goals.filter((item) => item !== goal);
	return goals.length < MAX_GOALS ? [...goals, goal] : goals;
}
export const useOnboardingStore = create<OnboardingAnswers & OnboardingActions>()((set, get) => ({
	...initialAnswers,
	manualModules: false,
	set: (key, value) =>
		set({ [key]: value, ...(key === "modules" ? { manualModules: true } : {}) } as Pick<
			OnboardingAnswers,
			typeof key
		>),
	toggleGoal: (goal) => {
		const goals = toggleRankedGoal(get().goals, goal);
		set({ goals, ...(get().manualModules ? {} : { modules: modulesForGoals(goals) }) });
	},
	toggleModule: (moduleId) => {
		const modules = get().modules;
		set({
			manualModules: true,
			modules: modules.includes(moduleId)
				? modules.filter((item) => item !== moduleId)
				: [...modules, moduleId],
		});
	},
	toggleWorkday: (index) => {
		set({ workdays: get().workdays.map((on, day) => (day === index ? !on : on)) });
	},
	toggleConnection: (connection) => {
		const connections = get().connections;
		set({ connections: { ...connections, [connection]: !connections[connection] } });
	},
	toggleReminder: (reminder) => {
		const reminders = get().reminders;
		set({ reminders: { ...reminders, [reminder]: !reminders[reminder] } });
	},
	applyIntro: (answers) => {
		set({
			...answers,
			path: "talk",
			...(answers.goals && !get().manualModules ? { modules: modulesForGoals(answers.goals) } : {}),
		});
	},

	complete: () => set({ completed: true }),
	reset: () => set({ ...initialAnswers, manualModules: false }),
}));
