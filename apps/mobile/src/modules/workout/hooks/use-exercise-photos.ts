import { useEffect } from "react";
import { useAuth } from "@/modules/auth";
import { createDocumentStore } from "@/lib/storage/document-store";
import { writeJson } from "@/lib/storage/json-file";
import { isRecord } from "@/lib/storage/parse";
import { forgetLocalPhoto } from "@/lib/photos/pick-photo";

// A private index, outside the synced exercise records and exported templates.
const indexName = "exercise-photos";
const photos = createDocumentStore<Record<string, string>>(indexName, {}, (raw) =>
	isRecord(raw)
		? Object.fromEntries(
				Object.entries(raw).filter(
					(pair): pair is [string, string] =>
						typeof pair[1] === "string" &&
						/^file:\/\/.*\/exercise-photos\/[a-z0-9-]+\.(jpg|jpeg|png|webp|heic)$/i.test(pair[1]),
				),
			)
		: {},
);
export function useExercisePhoto(id?: string) {
	const { user } = useAuth();
	const key = (exerciseId: string) => JSON.stringify([user?.id ?? null, exerciseId]);
	const uri = photos((state) => (id ? state.data[key(id)] : undefined));
	useEffect(() => {
		void photos.getState().hydrate();
	}, []);
	const save = async (exerciseId: string, next?: string) => {
		await photos.getState().hydrate();
		const name = key(exerciseId);
		const old = photos.getState().data[name];
		if (old === next) return;
		const updated = { ...photos.getState().data };
		if (next) updated[name] = next;
		else delete updated[name];
		// Persist before dropping the previous file. The usual document update is debounced.
		await writeJson(indexName, updated);
		photos.setState({ data: updated });
		forgetLocalPhoto(old);
	};
	return { uri, save };
}
