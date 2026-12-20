import { useExercisePhoto } from "../hooks/use-exercise-photos";
import { pickPhoto, forgetLocalPhoto, PHOTO_MESSAGES } from "@/lib/photos/pick-photo";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { showDialog } from "@/components/ui/dialog";
import { FilterChip, Footer, ScreenTitle } from "@/components/module-ui";
import { Icon } from "@/components/icons";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { newId } from "@/lib/day";
import { haptics } from "@/lib/haptics";
import { useAuth } from "@/modules/auth";
import { usePoTheme } from "@/theme";
import { deleteExercise, saveExercise } from "../data/training-actions";
import { useTraining } from "../hooks/use-training";
import {
	type CatalogExercise,
	driveFileId,
	httpsUrl,
	EQUIPMENT,
	EQUIPMENT_LABELS,
	type Equipment,
	type ExerciseMedia,
	type ExerciseUnit,
	exerciseById,
	PATTERN_LABELS,
	PATTERNS,
	type Pattern,
} from "../lib/exercise-guide";
import { mediaTypeOf, uploadMedia } from "@/lib/photos/media-upload";
import { DrivePlayer } from "./drive-player";
import { ExerciseDemo } from "./exercise-demo";
import { Card } from "./home-cards";
import { trainingRoutes } from "../navigation";
import { TrainingScreen } from "./training-screen";

const UNITS: readonly { id: ExerciseUnit; label: string }[] = [
	{ id: "reps", label: "Reps" },
	{ id: "s", label: "Seconds" },
	{ id: "min", label: "Minutes" },
];
const PICKABLE: readonly Pattern[] = PATTERNS.filter((pattern) => pattern !== "sport");

type Draft = {
	name: string;
	category: string;
	pattern: Pattern;
	level: number;
	unit: ExerciseUnit;
	each: boolean;
	weighted: boolean;
	equipment: Equipment[];
	cues: [string, string, string];
	media: ExerciseMedia;
};

function draftOf(exercise: CatalogExercise | null): Draft {
	return {
		category: exercise?.category ?? "",
		name: exercise?.name ?? "",
		pattern: exercise?.pattern ?? "conditioning",
		level: exercise?.level ?? 3,
		unit: exercise?.unit ?? "reps",
		each: exercise?.each ?? false,
		weighted: exercise?.weighted ?? false,
		equipment: [...(exercise?.equipment ?? [])],
		cues: [...(exercise?.cues ?? ["", "", ""])] as [string, string, string],
		media: { ...exercise?.media },
	};
}

function Section({ title, hint }: { title: string; hint?: string }) {
	return (
		<View style={styles.section}>
			<PoText variant="row15">{title}</PoText>
			{hint ? (
				<PoText variant="meta13" tone="textSecondary">
					{hint}
				</PoText>
			) : null}
		</View>
	);
}

/**
 * Make or change one of your exercises: name, category, level, unit, equipment, cues, and media: a photo or animation uploaded to the app's storage, or a Google
 * Drive video link.
 */
export function ExerciseEditorScreen({ id }: { id?: string }) {
	const { colors } = usePoTheme();
	const { token, status } = useAuth();
	const data = useTraining();
	const local = useExercisePhoto(id);
	const [selected, setSelected] = useState<string | null | undefined>(undefined);
	const pending = useRef<string | null>(null);
	const kept = selected === undefined ? local.uri : selected;
	useEffect(() => () => forgetLocalPhoto(pending.current), []);
	const choose = async () => {
		setUploading("image");
		const result = await pickPhoto("library", "exercise-photos", null);
		setUploading(null);
		if (result.status === "canceled") return;
		if (result.status !== "ok") {
			setNotice(PHOTO_MESSAGES[result.status]);
			return;
		}
		forgetLocalPhoto(pending.current);
		pending.current = result.uri;
		setSelected(result.uri);
		setNotice(null);
	};
	const current = id ? exerciseById(id) : null;
	const [draft, setDraft] = useState<Draft>(() => draftOf(current));
	// Filled once saved exercises have loaded, so editing shows the saved values.
	const loaded = useRef(!id);
	const [uploading, setUploading] = useState<"image" | "animation" | null>(null);
	const [saving, setSaving] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const signedIn = status === "signed-in" && token !== null;

	// An exercise that loads after the first render (synced data).
	useEffect(() => {
		if (loaded.current || data.loading || !current) return;
		loaded.current = true;
		setDraft(draftOf(current));
	}, [current, data.loading]);

	const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
		setDraft((previous) => ({ ...previous, [key]: value }));
	const setMedia = (change: Partial<ExerciseMedia>) =>
		setDraft((previous) => {
			const media = { ...previous.media, ...change };
			for (const key of Object.keys(media) as (keyof ExerciseMedia)[]) {
				if (!media[key]) delete media[key];
			}
			return { ...previous, media };
		});

	const pick = async (slot: "image" | "animation") => {
		if (!signedIn || !token) {
			setNotice("Sign in from Profile to upload media. You can paste a link instead.");
			return;
		}
		setNotice(null);
		try {
			const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
			if (!permission.granted) {
				setNotice("Allow photo access in Settings to pick a file.");
				return;
			}
			// No editing, so an animated GIF stays animated.
			const result = await ImagePicker.launchImageLibraryAsync({
				mediaTypes: ["images"],
				allowsEditing: false,
				quality: slot === "animation" ? 1 : 0.8,
			});
			const asset = result.canceled ? null : result.assets[0];
			if (!asset) return;
			const type = mediaTypeOf(asset.mimeType, asset.uri);
			if (!type) {
				setNotice("Pick a JPEG, PNG, WebP or GIF.");
				return;
			}
			setUploading(slot);
			const url = await uploadMedia(token, { uri: asset.uri, type });
			setMedia({ [slot]: url });
			haptics.success();
		} catch (error) {
			console.error("[training] media upload failed", error);
			setNotice(error instanceof Error ? error.message : "The upload failed. Try again.");
		} finally {
			setUploading(null);
		}
	};

	const save = async () => {
		const name = draft.name.trim().slice(0, 60);
		if (name.length < 2) {
			setNotice("Give it a name.");
			return;
		}
		if (data.savedExercises.some((item) => item.name === name && item.id !== id)) {
			setNotice("You already have an exercise with that name.");
			return;
		}
		if ([draft.media.image, draft.media.animation].some((url) => url && !httpsUrl(url))) {
			setNotice("Enter a valid HTTPS image link.");
			return;
		}
		if (draft.media.video && !driveFileId(draft.media.video)) {
			setNotice("The video link must be a Google Drive file link.");
			return;
		}
		const cues = draft.cues.map((cue) => cue.trim()) as [string, string, string];
		const media = Object.keys(draft.media).length > 0 ? { media: draft.media } : {};
		const exercise: CatalogExercise = {
			id: id ?? `u-${newId()}`,
			name,
			category: draft.category.trim().slice(0, 40),
			pattern: draft.pattern,
			level: draft.level,
			equipment: draft.equipment,
			unit: draft.unit,
			...(draft.each ? { each: true } : {}),
			...(draft.weighted ? { weighted: true } : {}),
			photo: "",
			cues,
			...media,
			custom: true,
		};
		setSaving(true);
		setNotice(null);
		try {
			await saveExercise(exercise);
			if (selected !== undefined) {
				await local.save(exercise.id, selected ?? undefined);
				pending.current = null;
			}
			haptics.success();
			trainingRoutes.back("/training/exercises");
		} catch (error) {
			console.error("[training] could not save the exercise", error);
			setNotice("Couldn't save on this phone. Try again.");
			setSaving(false);
		}
	};

	const remove = () => {
		if (!id) return;
		showDialog(
			`Delete ${draft.name || "this exercise"}?`,
			"Programs that use it skip it from now on. Logged sets stay.",
			[
				{ text: "Keep", style: "cancel" },
				{
					text: "Delete",
					style: "destructive",
					onPress: () => {
						deleteExercise(id)
							.then(() => local.save(id))
							.then(() => trainingRoutes.back("/training/exercises"))
							.catch((error: unknown) => {
								console.error("[training] could not delete the exercise", error);
								setNotice("Couldn't save on this phone. Try again.");
							});
					},
				},
			],
		);
	};

	const mediaRow = (slot: "image" | "animation", label: string) => {
		const value = draft.media[slot];
		return (
			<View style={styles.media}>
				<View style={styles.mediaHead}>
					<PoText variant="meta13" tone="textSecondary" style={styles.flex}>
						{value ? `${label} added` : label}
					</PoText>
					{value ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={`Remove the ${label.toLowerCase()}`}
							onPress={() => setMedia({ [slot]: undefined })}
							hitSlop={8}
						>
							<Icon name="Line/Close" size={16} color={colors.textSecondary} />
						</Pressable>
					) : null}
				</View>
				{signedIn ? (
					<PillButton
						label={
							uploading === slot
								? "Uploading…"
								: value
									? `Replace ${label.toLowerCase()}`
									: `Upload ${label.toLowerCase()}`
						}
						variant="secondary"
						disabled={uploading !== null}
						accessory={
							uploading === slot ? (
								<ActivityIndicator size="small" color={colors.textPrimary} />
							) : undefined
						}
						onPress={() => void pick(slot)}
					/>
				) : null}
				<TextField
					label={`Link to the ${label.toLowerCase()}`}
					value={value ?? ""}
					onChangeText={(text) => setMedia({ [slot]: text.trim() || undefined })}
					placeholder="https://…"
				/>
			</View>
		);
	};

	const previewName = draft.name;

	return (
		<TrainingScreen>
			<ScreenTitle
				eyebrow={id ? "Your exercise" : "New exercise"}
				title={previewName || "Make an exercise"}
			/>
			<Card>
				{kept || draft.media.image || draft.media.animation ? (
					<ExerciseDemo
						media={kept ? { image: kept } : draft.media}
						name={previewName}
						photo=""
						height={200}
						radius={12}
					/>
				) : null}
				<PillButton
					label={kept ? "Replace photo" : "Choose a photo"}
					variant="secondary"
					disabled={uploading !== null || saving}
					onPress={() => void choose()}
				/>
				{kept ? (
					<PillButton
						label="Remove local photo"
						variant="ghost"
						onPress={() => {
							forgetLocalPhoto(pending.current);
							pending.current = null;
							setSelected(null);
						}}
					/>
				) : null}
				<PoText variant="meta13" tone="textSecondary">
					Saved on this device only. Takes priority over linked media.
				</PoText>
			</Card>
			<Card>
				<TextField
					label="Name"
					value={draft.name}
					onChangeText={(text) => set("name", text)}
					placeholder="Ring muscle-up"
				/>
				<TextField
					label="Your category (optional)"
					value={draft.category}
					onChangeText={(value) => set("category", value.slice(0, 40))}
					placeholder="Boxing drills, Pull day…"
				/>
				<Section title="Movement" />
				<View style={styles.wrap}>
					{PICKABLE.map((pattern) => (
						<FilterChip
							key={pattern}
							label={PATTERN_LABELS[pattern]}
							selected={draft.pattern === pattern}
							onPress={() => set("pattern", pattern)}
						/>
					))}
				</View>
				<Section title="Counted in" />
				<View style={styles.wrap}>
					{UNITS.map((unit) => (
						<FilterChip
							key={unit.id}
							label={unit.label}
							selected={draft.unit === unit.id}
							onPress={() => set("unit", unit.id)}
						/>
					))}
					<FilterChip
						label="Each side"
						selected={draft.each}
						onPress={() => set("each", !draft.each)}
					/>
					<FilterChip
						label="With weight (kg)"
						selected={draft.weighted}
						onPress={() => set("weighted", !draft.weighted)}
					/>
				</View>
				<Section
					title={`Level ${draft.level} of 10`}
					hint="1 is anyone, 10 is years of practice."
				/>
				<View style={styles.wrap}>
					{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
						<FilterChip
							key={level}
							label={String(level)}
							selected={draft.level === level}
							onPress={() => set("level", level)}
						/>
					))}
				</View>
				<Section title="Needs" hint="Leave empty for bodyweight anywhere." />
				<View style={styles.wrap}>
					{EQUIPMENT.map((item) => (
						<FilterChip
							key={item}
							label={EQUIPMENT_LABELS[item]}
							selected={draft.equipment.includes(item)}
							onPress={() =>
								set(
									"equipment",
									draft.equipment.includes(item)
										? draft.equipment.filter((other) => other !== item)
										: [...draft.equipment, item],
								)
							}
						/>
					))}
				</View>
			</Card>
			<Card>
				<Section title="How to do it" hint="Three short cues, shown during workouts." />
				{draft.cues.map((cue, index) => (
					<TextField
						key={`cue-${index + 1}`}
						label={`Cue ${index + 1}`}
						value={cue}
						onChangeText={(text) => {
							const cues = [...draft.cues] as [string, string, string];
							cues[index] = text.slice(0, 100);
							set("cues", cues);
						}}
						placeholder={index === 0 ? "Hands under the shoulders" : ""}
					/>
				))}
			</Card>
			<Card>
				<Section
					title="Online media"
					hint="Use a direct HTTPS link. Signed-in uploads go to account storage."
				/>
				{mediaRow("image", "Photo")}
				{mediaRow("animation", "Animation")}
			</Card>
			<Card>
				<Section
					title="Video"
					hint="Paste a Google Drive link. Share the file as “Anyone with the link” so it can play."
				/>
				<TextField
					label="Google Drive link"
					value={draft.media.video ?? ""}
					onChangeText={(text) => setMedia({ video: text.trim() || undefined })}
					placeholder="https://drive.google.com/file/d/…"
				/>
				{draft.media.video && driveFileId(draft.media.video) ? (
					<DrivePlayer link={draft.media.video} height={200} />
				) : null}
			</Card>
			{notice ? (
				<PoText variant="meta13" tone="textDanger">
					{notice}
				</PoText>
			) : null}
			<Footer>
				{current?.custom ? (
					<PillButton label="Delete" variant="secondary" style={styles.flex} onPress={remove} />
				) : null}
				<PillButton
					label={saving ? "Saving…" : "Save"}
					disabled={saving || uploading !== null}
					style={styles.flex}
					onPress={() => void save()}
				/>
			</Footer>
		</TrainingScreen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	section: { gap: 2, marginTop: 4 },
	wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	media: { gap: 8 },
	mediaHead: { flexDirection: "row", alignItems: "center", gap: 8 },
});
