import * as SecureStore from "@/lib/secure-store";
import { isResumable, type OnboardingRoute, onboardingRoutes } from "../lib/flow";
import { mergeStoredAnswers, pickAnswers } from "./answers-storage";
import { modulesForGoals, type OnboardingAnswers } from "./onboarding-store";

const DRAFT_KEY = "personal-os.onboarding.draft";

export type OnboardingDraft = {
	manualModules: boolean;
	answers: OnboardingAnswers;
	route: OnboardingRoute | null;
};

const knownRoutes = new Set<string>(Object.values(onboardingRoutes));

/** Rebuilds a draft from stored JSON; anything unrecognised falls back safely. */
export function parseDraft(raw: unknown): OnboardingDraft | null {
	if (typeof raw !== "object" || raw === null) return null;
	const { answers, route, manualModules } = raw as {
		manualModules?: unknown;
		answers?: unknown;
		route?: unknown;
	};
	const knownRoute =
		typeof route === "string" && knownRoutes.has(route) ? (route as OnboardingRoute) : null;
	const saved = mergeStoredAnswers(answers);
	return {
		manualModules:
			typeof manualModules === "boolean"
				? manualModules
				: saved.modules.join() !== modulesForGoals(saved.goals).join(),
		answers: saved,
		route: knownRoute && isResumable(knownRoute) ? knownRoute : null,
	};
}

/** The unfinished onboarding (answers so far and the step it was on), if any. */
export async function loadDraft(): Promise<OnboardingDraft | null> {
	const json = await SecureStore.getItemAsync(DRAFT_KEY);
	if (!json) return null;
	return parseDraft(JSON.parse(json));
}

// Order writes and deletion even if secure storage is slow during a route transition.
let pending = Promise.resolve();
function enqueue(write: () => Promise<void>) {
	const result = pending.then(write);
	pending = result.catch(() => undefined);
	return result;
}
export function saveDraft(
	answers: OnboardingAnswers,
	route: OnboardingRoute | null,
	manualModules: boolean,
) {
	const value = JSON.stringify({ answers: pickAnswers(answers), route, manualModules });
	return enqueue(() => SecureStore.setItemAsync(DRAFT_KEY, value));
}
export function clearDraft() {
	return enqueue(() => SecureStore.deleteItemAsync(DRAFT_KEY));
}
