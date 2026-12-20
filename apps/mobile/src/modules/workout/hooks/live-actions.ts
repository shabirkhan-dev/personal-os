import { showDialog } from "@/components/ui/dialog";
import { router } from "expo-router";
import { type Template, templateById } from "../lib/library";
import { useLiveSession } from "./live-store";

/** Starts a session from its template and opens the right screen: rounds for boxing, sets otherwise. */
export function startSession(templateId: string, now = Date.now(), custom?: Template): void {
	const store = useLiveSession.getState();
	if (!store.hydrated) {
		void store.hydrate().then(() => startSession(templateId, now, custom));
		return;
	}
	const live = store.data;
	const template =
		(live?.template === templateId ? live.snapshot : null) ?? custom ?? templateById(templateId);
	if (!template) return;
	if (live && live.template !== templateId) {
		const active = live.snapshot ?? templateById(live.template);
		showDialog(
			"Workout in progress",
			"Resume your current workout or discard it to start another.",
			[
				{ text: "Cancel", style: "cancel" },
				...(active ? [{ text: "Resume", onPress: () => startSession(live.template) }] : []),
				{
					text: "Discard and start",
					style: "destructive",
					onPress: () => {
						if (useLiveSession.getState().data?.startedAtMs !== live.startedAtMs) return;
						endLive();
						startSession(templateId, Date.now(), custom);
					},
				},
			],
		);
		return;
	}
	if (!live || live.template !== templateId) {
		store.update(() => ({
			template: templateId,
			startedAtMs: now,
			exercise: 0,
			set: 0,
			sets: [],
			restUntilMs: null,
			pausedAtMs: null,
			pausedMs: 0,
			snapshot: template,
		}));
	}
	router.push(template.rounds ? "/training/boxing" : "/training/live");
}

export function endLive(): void {
	useLiveSession.getState().update(() => null);
}
