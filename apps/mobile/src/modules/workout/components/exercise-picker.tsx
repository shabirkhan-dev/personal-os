import { saveProgram } from "../data/training-actions";
import { routineProgram } from "../lib/programs/routine";
import { KeyboardAwareScrollView } from "@/components/ui/keyboard-aware-scroll-view";
import { QuickCreate } from "./quick-create";
import { newId } from "@/lib/day";
import { PillButton } from "@/components/ui/pill-button";
import { templateRoutes } from "@/modules/templates/navigation";
import { startSession } from "../hooks/live-actions";
import { freestyle } from "../lib/starters";
import { SPORT_LABELS, SPORTS, type Sport } from "../lib/training-model";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FilterChip, ScreenTitle } from "@/components/module-ui";
import { PoText } from "@/components/ui/po-text";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { usePoTheme } from "@/theme";
import { useCatalog } from "../hooks/use-catalog";
import { useTraining } from "../hooks/use-training";
import {
	type CatalogExercise,
	canDo,
	type Equipment,
	EQUIPMENT_LABELS,
	PATTERN_LABELS,
	PATTERNS,
	type Pattern,
} from "../lib/exercise-guide";
import { ExerciseThumb } from "./exercise-demo";
import { HowToSheet, type HowToTarget } from "./how-to-sheet";
import { trainingRoutes } from "../navigation";
import { TrainingScreen } from "./training-screen";

/** "Pull-ups · level 4 · Pull-up bar" */
export function catalogLine(exercise: CatalogExercise): string {
	const needs = exercise.equipment.map((item) => EQUIPMENT_LABELS[item]).join(", ");
	return `${exercise.category ?? PATTERN_LABELS[exercise.pattern]} · level ${exercise.level}${needs ? ` · ${needs}` : ""}`;
}

const PICKABLE: readonly Pattern[] = PATTERNS.filter((pattern) => pattern !== "sport");

function useFiltered(
	query: string,
	pattern: Pattern | null,
	equipment: readonly Equipment[] | null,
) {
	// The merged exercises as state, so a new or changed exercise shows straight away.
	const byName = useCatalog((state) => state.byName);
	return useMemo(() => {
		const words = query.trim().toLowerCase();
		return [...byName.values()].filter(
			(exercise) =>
				exercise.pattern !== "sport" &&
				(pattern === null || exercise.pattern === pattern) &&
				(equipment === null || canDo(exercise, equipment)) &&
				(!words ||
					[exercise.name, exercise.category, PATTERN_LABELS[exercise.pattern]].some((value) =>
						value?.toLowerCase().includes(words),
					)),
		);
	}, [query, pattern, equipment, byName]);
}

/** Search, pattern chips and an "only what I can do" switch. */
function Filters({
	query,
	onQuery,
	pattern,
	onPattern,
	mine,
	onMine,
}: {
	query: string;
	onQuery: (value: string) => void;
	pattern: Pattern | null;
	onPattern: (value: Pattern | null) => void;
	mine: boolean;
	onMine: (value: boolean) => void;
}) {
	const catalog = useCatalog((state) => state.source);
	const categories = [
		...new Set(catalog.flatMap((item) => (item.category ? [item.category] : []))),
	];
	return (
		<View style={styles.filters}>
			<TextField
				label="Search or create"
				value={query}
				onChangeText={onQuery}
				placeholder="Exercise name or category"
			/>
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				contentContainerStyle={styles.chips}
			>
				<FilterChip label="My equipment" selected={mine} onPress={() => onMine(!mine)} />
				<FilterChip
					label="All"
					selected={pattern === null && !query && !mine}
					onPress={() => {
						onPattern(null);
						onQuery("");
						onMine(false);
					}}
				/>
				{categories.map((category) => (
					<FilterChip
						key={"cat-" + category}
						label={category}
						selected={query === category}
						onPress={() => {
							onPattern(null);
							onQuery(query === category ? "" : category);
						}}
					/>
				))}
				{PICKABLE.map((item) => (
					<FilterChip
						key={item}
						label={PATTERN_LABELS[item]}
						selected={pattern === item}
						onPress={() => {
							if (categories.includes(query)) onQuery("");
							onPattern(pattern === item ? null : item);
						}}
					/>
				))}
			</ScrollView>
		</View>
	);
}

function ExerciseRow({
	exercise,
	onPress,
	toggle,
	position,
	last,
}: {
	exercise: CatalogExercise;
	onPress: () => void;
	toggle?: () => void;
	position?: number;
	last: boolean;
}) {
	const { colors } = usePoTheme();
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			style={[
				styles.row,
				last ? null : { borderBottomWidth: 1, borderBottomColor: colors.borderDefault },
			]}
		>
			<ExerciseThumb name={exercise.name} photo={exercise.photo} size={48} />
			<View style={styles.flex}>
				<PoText variant="row15">{exercise.name}</PoText>
				<PoText variant="meta13" tone="textSecondary">
					{catalogLine(exercise)}
				</PoText>
			</View>
			{toggle ? (
				<FilterChip
					label={position ? String(position) : "+ Add"}
					selected={!!position}
					onPress={toggle}
				/>
			) : null}
		</Pressable>
	);
}

/** Picks an exercise to add to a designed program. */
export function ExercisePickerSheet({
	visible,
	equipment,
	onPick,
	onClose,
}: {
	visible: boolean;
	equipment: readonly Equipment[];
	onPick: (exercise: CatalogExercise) => void;
	onClose: () => void;
}) {
	const [query, setQuery] = useState("");
	const [pattern, setPattern] = useState<Pattern | null>(null);
	const [mine, setMine] = useState(false);
	const list = useFiltered(query, pattern, mine ? equipment : null);

	return (
		<Sheet visible={visible} title="Add an exercise" onClose={onClose}>
			<Filters
				query={query}
				onQuery={setQuery}
				pattern={pattern}
				onPattern={setPattern}
				mine={mine}
				onMine={setMine}
			/>
			<QuickCreate
				query={query}
				pattern={pattern}
				onCreated={(item) => {
					setQuery("");
					onPick(item);
				}}
			/>
			<View>
				{list.map((exercise, index) => (
					<ExerciseRow
						key={exercise.id}
						exercise={exercise}
						last={index === list.length - 1}
						onPress={() => onPick(exercise)}
					/>
				))}
				{list.length === 0 ? (
					<PoText variant="meta13" tone="textSecondary">
						Nothing matches. Try another word, or turn off "My equipment".
					</PoText>
				) : null}
			</View>
		</Sheet>
	);
}

/** Every exercise Training knows, with its demo, cues and a video link. */
export function ExerciseLibraryScreen() {
	const { colors } = usePoTheme();
	const { settings, loading, error } = useTraining();
	const [naming, setNaming] = useState(false);
	const [title, setTitle] = useState("");
	const [saving, setSaving] = useState(false);
	const [failure, setFailure] = useState(false);
	const [selection, setSelection] = useState<CatalogExercise[]>([]);
	const [sport, setSport] = useState<Sport>("other");
	const toggle = (item: CatalogExercise) =>
		setSelection((prev) =>
			prev.some((x) => x.id === item.id) ? prev.filter((x) => x.id !== item.id) : [...prev, item],
		);
	const save = async () => {
		if (saving || !title.trim() || selection.length > 12) return;
		setSaving(true);
		setFailure(false);
		const program = routineProgram(
			newId(),
			title.trim().slice(0, 40),
			selection,
			sport,
			new Date(),
		);
		try {
			await saveProgram(program);
			setNaming(false);
			setTitle("");
			trainingRoutes.program(program.id);
		} catch (caught) {
			console.error("[training] could not save routine", caught);
			setFailure(true);
		} finally {
			setSaving(false);
		}
	};
	const start = () => {
		if (!selection.length) return;
		const template = freestyle("free-" + newId(), selection, sport);
		startSession(template.id, Date.now(), template);
	};
	const [query, setQuery] = useState("");
	const [pattern, setPattern] = useState<Pattern | null>(null);
	const [mine, setMine] = useState(false);
	const [open, setOpen] = useState<(HowToTarget & { id: string }) | null>(null);
	const list = useFiltered(query, pattern, mine ? settings.equipment : null);

	return (
		<TrainingScreen
			ask={false}
			scroll={false}
			action={{
				icon: "Line/Plus",
				label: "New exercise",
				onPress: () => trainingRoutes.exerciseEditor(),
			}}
		>
			<KeyboardAwareScrollView contentContainerStyle={styles.filters}>
				<ScreenTitle eyebrow={`${list.length} exercises`} title="Exercise library" />
				{selection.length ? (
					<View style={styles.filters}>
						<PoText variant="meta13" tone="textSecondary">
							{selection.map((item) => item.name).join(" → ")}
						</PoText>
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							contentContainerStyle={styles.chips}
						>
							{["other" as const, ...SPORTS.filter((id) => id !== "other")].map((id) => (
								<FilterChip
									key={id}
									label={SPORT_LABELS[id]}
									selected={sport === id}
									onPress={() => setSport(id)}
								/>
							))}
						</ScrollView>
					</View>
				) : (
					<PillButton
						label="Import JSON or copy an AI prompt"
						variant="secondary"
						onPress={() => templateRoutes.browse("training")}
					/>
				)}

				<Filters
					query={query}
					onQuery={setQuery}
					pattern={pattern}
					onPattern={setPattern}
					mine={mine}
					onMine={setMine}
				/>
				{!loading && !error ? (
					<QuickCreate
						query={query}
						pattern={pattern}
						onCreated={(item) => {
							setQuery("");
							toggle(item);
						}}
					/>
				) : null}
				<View style={[styles.card, { backgroundColor: colors.bgSurface }]}>
					{list.map((exercise, index) => (
						<ExerciseRow
							key={exercise.id}
							exercise={exercise}
							toggle={() => toggle(exercise)}
							position={selection.findIndex((item) => item.id === exercise.id) + 1}
							last={index === list.length - 1}
							onPress={() =>
								setOpen({
									id: exercise.id,
									name: exercise.name,
									photo: exercise.photo,
									line: catalogLine(exercise),
								})
							}
						/>
					))}
					{list.length === 0 ? (
						<PoText variant="meta13" tone="textSecondary" style={styles.empty}>
							Nothing matches that search.
						</PoText>
					) : null}
				</View>
			</KeyboardAwareScrollView>
			{selection.length ? (
				<View style={styles.actions}>
					<PillButton
						style={styles.flex}
						variant="secondary"
						label="Save routine"
						onPress={() => setNaming(true)}
					/>
					<PillButton style={styles.flex} label={"Start · " + selection.length} onPress={start} />
				</View>
			) : null}
			<Sheet
				visible={naming}
				title="Save routine"
				onClose={() => setNaming(false)}
				action={{
					label: "Save to Programs",
					disabled: saving || !title.trim() || selection.length > 12,
					onPress: () => void save(),
				}}
			>
				<TextField
					label="Routine name"
					value={title}
					onChangeText={(text) => setTitle(text.slice(0, 40))}
					placeholder="Boxing and strength"
				/>
				<PoText variant="meta13" tone="textSecondary">
					{selection.length > 12
						? "Choose up to 12 exercises per saved session."
						: "Save as an editable four-week program. Your current plan stays active."}
				</PoText>
				{failure ? (
					<PoText variant="meta13" tone="textDanger">
						Couldn’t save this routine. Try again.
					</PoText>
				) : null}
			</Sheet>
			<HowToSheet
				target={open}
				onClose={() => setOpen(null)}
				onEdit={() => {
					const id = open?.id;
					setOpen(null);
					if (id) trainingRoutes.exerciseEditor(id);
				}}
			/>
		</TrainingScreen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	actions: { flexDirection: "row", gap: 8 },
	filters: { gap: 12 },
	chips: { gap: 8, paddingVertical: 2 },
	row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
	card: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 4 },
	empty: { paddingVertical: 16 },
});
