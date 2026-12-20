import { AppState } from "react-native";
import { usePathname } from "expo-router";
import { useEffect } from "react";
import { isResumable, type OnboardingRoute, routeForPathname } from "../lib/flow";
import { saveDraft } from "./draft-storage";
import { useOnboardingProgress } from "./onboarding-progress";
import { useOnboardingStore } from "./onboarding-store";

const SAVE_DELAY_MS = 300;

let currentRoute: OnboardingRoute | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function flush() {
	clearTimeout(timer);
	if (!currentRoute || useOnboardingProgress.getState().completed) return;
	const state = useOnboardingStore.getState();
	saveDraft(state, currentRoute, state.manualModules).catch((error: unknown) =>
		console.warn("[onboarding] could not save progress", error),
	);
}
function scheduleSave() {
	clearTimeout(timer);
	timer = setTimeout(flush, SAVE_DELAY_MS);
}

/**
 * Saves the answers and the current step while onboarding runs, so closing the app mid-way
 * loses nothing and the next launch continues on the same step.
 */
export function useDraftAutosave(): void {
	const pathname = usePathname();

	useEffect(() => {
		const route = routeForPathname(pathname);
		if (!route || !isResumable(route)) return;
		currentRoute = route;
		flush();
	}, [pathname]);

	useEffect(() => {
		const subscription = AppState.addEventListener("change", (state) => {
			if (state !== "active") flush();
		});
		const unsubscribe = useOnboardingStore.subscribe(scheduleSave);
		return () => {
			unsubscribe();
			subscription.remove();
			flush();
			currentRoute = null;
		};
	}, []);
}
