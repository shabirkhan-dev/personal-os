import { useCatalog } from "../hooks/use-catalog";
import { ExercisePickerSheet } from "./exercise-picker";
import { quickExercise } from "../lib/starters";
import { useReadiness } from "../hooks/use-readiness";
import { adjustExercise, equipmentSwap, type SetDraft } from "../lib/recovery";
import { guideFor, EQUIPMENT_LABELS, type CatalogExercise } from "../lib/exercise-guide";
import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icons";
import { FilterChip, EmptyCard, Footer, ScreenTitle, Segments } from "@/components/module-ui";
import { DotTimer } from "@/components/ui/dot-timer";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { haptics } from "@/lib/haptics";
import { useNow } from "@/lib/use-now";
import { voiceOut } from "@/lib/voice";
import { usePoTheme } from "@/theme";
import { type LiveSession, useLiveSession } from "../hooks/live-store";
import { useTraining } from "../hooks/use-training";
import { setsLabel, templateById } from "../lib/library";
import { logsSets, secondsLeft, timedSeconds, togglePause } from "../lib/live-math";
import { clockTime, lastValue } from "../lib/training-math";
import { trainingRoutes } from "../navigation";
import { useRestAlert } from "../hooks/use-rest-alert";
import { ExerciseDemo, ExerciseThumb } from "./exercise-demo";
import { Card } from "./home-cards";
import { FinishSheet } from "./finish-sheet";
import { HowToSheet, plannedLine } from "./how-to-sheet";
import { TrainingScreen } from "./training-screen";

/** A chip laid over the demo: How to, Pause, Resume. */
function DemoChip({
	icon,
	label,
	onPress,
}: {
	icon: "Help" | "Pause" | "Filled/Play";
	label: string;
	onPress: () => void;
}) {
	const { colors } = usePoTheme();
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			hitSlop={8}
			style={[styles.chip, { backgroundColor: colors.bgCanvas }]}
		>
			<Icon name={icon} size={14} color={colors.textPrimary} />
			<PoText variant="meta13">{label}</PoText>
		</Pressable>
	);
}

/**
 * Live session: one exercise at a time with its demo, the set to beat, a countdown for holds and
 * timed blocks, a rest timer (with an alert when the phone is locked), pause, and what's next.
 */
export function LiveScreen() {
	useKeepAwake();
	const { colors } = usePoTheme();
	const live = useLiveSession((state) => state.data);
	const hydrated = useLiveSession((state) => state.hydrated);
	const hydrate = useLiveSession((state) => state.hydrate);
	const update = useLiveSession((state) => state.update);
	const { sessions, progress, settings } = useTraining();
	const savedExercises = useCatalog((state) => state.source);
	const [undo, setUndo] = useState<LiveSession | null>(null);
	const [picking, setPicking] = useState<"add" | "swap" | null>(null);
	const [increment, setIncrement] = useState(2.5);
	const now = useNow(1000);
	const [finishing, setFinishing] = useState(false);
	const template = live?.snapshot ?? templateById(live?.template);
	const exercise = template?.exercises[live?.exercise ?? 0];
	const [howTo, setHowTo] = useState(false);
	const readiness = useReadiness(sessions, now);
	useEffect(() => {
		void hydrate();
	}, [hydrate]);
	const previous = exercise ? lastValue(sessions, exercise.name) : null;
	const recent = live?.sets
		.slice()
		.reverse()
		.find((set) => set.exercise === exercise?.name);
	const previousLoad = exercise?.weighted
		? sessions
				.find((session) =>
					session.sets.some((set) => set.exercise === exercise.name && set.kg !== undefined),
				)
				?.sets.find((set) => set.exercise === exercise.name && set.kg !== undefined)?.kg
		: undefined;
	const value =
		live?.draft?.value ??
		recent?.value ??
		exercise?.target ??
		(previous !== null ? previous + (readiness.level === "easy" ? 0 : 1) : 10);
	const kg = live?.draft?.kg ?? recent?.kg ?? exercise?.kg ?? previousLoad ?? 0;
	const timerStart = live?.draft?.start ?? null;
	const changeDraft = (change: (draft: SetDraft) => SetDraft) =>
		update((current) => {
			if (
				!current ||
				current.finishedSets ||
				current.exercise !== live?.exercise ||
				current.set !== live.set
			)
				return current;
			return { ...current, draft: change(current.draft ?? { value, kg, start: null }) };
		});
	const setTimerStart = (start: number | null) => changeDraft((draft) => ({ ...draft, start }));
	const setValue = (fn: (v: number) => number) =>
		changeDraft((draft) => ({ ...draft, value: fn(draft.value) }));
	const setKg = (fn: (v: number) => number) =>
		changeDraft((draft) => ({ ...draft, kg: fn(draft.kg) }));
	const paused = live?.pausedAtMs != null && !live.finishedSets;
	const restLeft =
		live?.restUntilMs && !paused
			? Math.max(0, Math.round((live.restUntilMs - now.getTime()) / 1000))
			: 0;
	const resting = restLeft > 0;
	useRestAlert(
		paused ? null : (live?.restUntilMs ?? null),
		exercise && live ? `${exercise.name}, set ${live.set + 1}. Let's go.` : "Next set. Let's go.",
	);

	const timedTotal = exercise ? timedSeconds(exercise, value) : null;
	const timerLeft =
		timerStart !== null && timedTotal !== null
			? secondsLeft(timerStart, timedTotal, live?.pausedAtMs ?? now.getTime())
			: timedTotal;
	const timerRunning = !paused && timerStart !== null && timerLeft !== null && timerLeft > 0;
	const timerDone = timerStart !== null && timerLeft === 0;
	useEffect(() => {
		if (!timerDone) return;
		haptics.success();
		voiceOut.speak("Time.");
	}, [timerDone]);
	const wasResting = useRef(false);
	useEffect(() => {
		// A pause zeroes the countdown too; only a rest that ran out gets the cue.
		if (wasResting.current && !resting && !paused && exercise && live) {
			haptics.success();
			voiceOut.speak(`Rest over. ${exercise.name}, set ${live.set + 1}.`);
		}
		wasResting.current = resting;
	}, [resting, paused, exercise, live]);

	if (!hydrated) return <TrainingScreen ask={false}>{null}</TrainingScreen>;
	if (!live || !template || !exercise) {
		return (
			<TrainingScreen ask={false}>
				<EmptyCard
					icon="Filled/Play"
					title="No session running"
					body="Start today's session from Training's Home or the session plan."
				>
					<PillButton label="Session plan" onPress={() => trainingRoutes.plan()} />
				</EmptyCard>
			</TrainingScreen>
		);
	}

	const elapsed = Math.round(
		((live.pausedAtMs ?? now.getTime()) - live.startedAtMs - live.pausedMs) / 1000,
	);
	const lastExercise = live.exercise >= template.exercises.length - 1;
	const lastSet = live.set >= exercise.sets - 1;
	const next = lastSet ? template.exercises[live.exercise + 1] : exercise;
	const before = lastValue(sessions, exercise.name);
	const unit = exercise.unit === "min" ? "min" : exercise.unit === "s" ? "seconds" : "reps";

	const advance = (done: boolean) => {
		haptics.tap();
		if (live.finishedSets) {
			setFinishing(true);
			return;
		}
		setUndo({ ...live, restUntilMs: null, draft: { value, kg, start: null } });
		const logged = done && logsSets(exercise);
		update((current) => {
			if (
				!current ||
				current.finishedSets ||
				current.exercise !== live.exercise ||
				current.set !== live.set
			)
				return current;
			const sets = logged
				? [
						...current.sets,
						{
							exercise: exercise.name,
							value,
							unit: exercise.unit === "s" ? ("s" as const) : ("reps" as const),
							...(exercise.weighted ? { kg } : {}),
						},
					]
				: current.sets;
			if (!done || lastSet) {
				if (lastExercise)
					return {
						...current,
						sets,
						draft: null,
						finishedSets: true,
						pausedAtMs: Date.now(),
						restUntilMs: null,
					};
				return {
					...current,
					draft: null,
					sets,
					exercise: current.exercise + 1,
					set: 0,
					restUntilMs: done && exercise.restS ? Date.now() + exercise.restS * 1000 : null,
				};
			}
			return {
				...current,
				draft: null,
				sets,
				set: current.set + 1,
				restUntilMs: exercise.restS ? Date.now() + exercise.restS * 1000 : null,
			};
		});
		if (lastExercise && (lastSet || !done)) setFinishing(true);
	};

	const pauseOrResume = () => {
		haptics.tap();
		update((current) => (current ? togglePause(current, Date.now()) : current));
	};
	const swap = equipmentSwap(exercise, savedExercises, settings.equipment);
	const adapt = (option?: CatalogExercise) =>
		update((current) => {
			if (
				!current ||
				current.exercise !== live.exercise ||
				current.set !== 0 ||
				current.finishedSets
			)
				return current;
			const exercises = [...template.exercises];
			exercises[current.exercise] = adjustExercise(exercise, option);
			return {
				...current,
				draft: {
					value: exercises[current.exercise]?.target ?? value,
					kg: option ? 0 : kg,
					start: null,
				},
				snapshot: { ...template, exercises },
			};
		});
	const guided = guideFor(exercise.name) !== null;

	return (
		<TrainingScreen
			ask={false}
			scroll={false}
			action={{ icon: "Filled/Edit", label: "Finish session", onPress: () => setFinishing(true) }}
		>
			<ScrollView style={styles.flex} contentContainerStyle={styles.body}>
				<ScreenTitle
					eyebrow={`Exercise ${live.exercise + 1} of ${template.exercises.length} · ${clockTime(elapsed)} in`}
					title={exercise.name}
				/>
				<View>
					<ExerciseDemo name={exercise.name} photo={exercise.photo} height={156} />
					<View style={styles.overlay}>
						{guided ? <DemoChip icon="Help" label="How to" onPress={() => setHowTo(true)} /> : null}
						<View style={styles.flex} />
						{!live.finishedSets ? (
							<DemoChip
								icon={paused ? "Filled/Play" : "Pause"}
								label={paused ? "Resume" : "Pause"}
								onPress={pauseOrResume}
							/>
						) : null}
					</View>
				</View>
				{undo && !paused && undo.startedAtMs === live.startedAtMs ? (
					<PillButton
						label={"Undo · " + (undo.snapshot?.exercises[undo.exercise]?.name ?? "last action")}
						variant="secondary"
						onPress={() => {
							update((current) =>
								current?.startedAtMs === undo.startedAtMs
									? {
											...undo,
											pausedMs:
												current.pausedMs +
												(current.pausedAtMs ? Date.now() - current.pausedAtMs : 0),
										}
									: current,
							);
							setUndo(null);
						}}
					/>
				) : null}
				{live.finishedSets ? (
					<Card>
						<PoText variant="row15">Last set recorded. Review and save the session.</PoText>
					</Card>
				) : null}
				{live.set === 0 && !live.finishedSets && !live.draft && !paused && swap ? (
					<Card>
						<PoText variant="row15">
							Equipment option · {swap.missing.map((id) => EQUIPMENT_LABELS[id]).join(", ")}
						</PoText>
						{swap.option ? (
							<PillButton
								label={`Use ${swap.option.name} today`}
								variant="secondary"
								onPress={() => adapt(swap.option)}
							/>
						) : (
							<PoText variant="meta13">
								No matching exercise in your library. Skip if the equipment is unavailable.
							</PoText>
						)}
					</Card>
				) : null}
				{live.set === 0 &&
				!live.finishedSets &&
				!live.draft &&
				!paused &&
				!swap &&
				readiness.level === "easy" &&
				exercise.sets > 1 ? (
					<Card>
						<PoText variant="row15">
							Lighter option · {exercise.sets - 1} sets and 30 seconds more rest
						</PoText>
						<PoText variant="meta13">
							{readiness.reasons.join(" · ")}. This adjustment applies to this exercise today. It
							won’t advance your program.
						</PoText>
						<PillButton label="Use lighter option" variant="secondary" onPress={() => adapt()} />
					</Card>
				) : null}
				{paused ? (
					<Card>
						<PoText variant="row15">Paused</PoText>
						<PoText variant="meta13" tone="textSecondary">
							The clock and rest are on hold. Resume when you're ready.
						</PoText>
					</Card>
				) : null}
				<Card>
					<PoText variant="eyebrow11" tone="textTertiary">
						{`Set ${live.set + 1} of ${exercise.sets}`}
					</PoText>
					<View style={styles.setRow}>
						<PoText variant="hero40">
							{value}
							<PoText
								variant="row15"
								tone="textSecondary"
							>{` ${unit}${exercise.each ? " each" : ""}`}</PoText>
						</PoText>
						<View style={styles.stepper}>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Less"
								onPress={() =>
									setValue((current) => Math.max(0, current - (exercise.unit === "s" ? 5 : 1)))
								}
								style={[styles.round, { backgroundColor: colors.bgSubtle }]}
							>
								<Icon name="Minus" size={18} color={colors.textPrimary} />
							</Pressable>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="More"
								onPress={() => setValue((current) => current + (exercise.unit === "s" ? 5 : 1))}
								style={[styles.round, { backgroundColor: colors.bgSubtle }]}
							>
								<Icon name="Line/Plus" size={18} color={colors.textPrimary} />
							</Pressable>
						</View>
					</View>
					{timedTotal !== null && timerLeft !== null ? (
						<View style={styles.timed}>
							<DotTimer
								ms={(timerStart === null ? timedTotal : timerLeft) * 1000}
								running={timerRunning}
								color="amber"
								label={timerDone ? "Time's up" : "Set timer"}
								disabled={paused || resting}
								onToggle={() => setTimerStart(timerStart === null || timerDone ? Date.now() : null)}
								onReset={() => setTimerStart(null)}
							/>
							<PoText variant="meta13" tone={timerDone ? "textSuccess" : "textSecondary"}>
								{timerRunning
									? "Tap to stop, hold to start over"
									: timerDone
										? "Time's up. Tap Done"
										: `Tap the timer to start ${clockTime(timedTotal)}`}
							</PoText>
						</View>
					) : null}
					{exercise.weighted ? (
						<View style={styles.setRow}>
							<PoText variant="title18">
								{`${kg} kg`}
								<PoText variant="meta13" tone="textSecondary">
									{"  load"}
								</PoText>
							</PoText>
							<View style={styles.stepper}>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel="Less weight"
									onPress={() => setKg((current) => Math.max(0, current - increment))}
									style={[styles.round, { backgroundColor: colors.bgSubtle }]}
								>
									<Icon name="Minus" size={18} color={colors.textPrimary} />
								</Pressable>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel="More weight"
									onPress={() => setKg((current) => current + increment)}
									style={[styles.round, { backgroundColor: colors.bgSubtle }]}
								>
									<Icon name="Line/Plus" size={18} color={colors.textPrimary} />
								</Pressable>
							</View>
						</View>
					) : null}
					{exercise.weighted ? (
						<View style={styles.stepper}>
							{[0.5, 1, 2.5, 5, 10].map((amount) => (
								<FilterChip
									key={amount}
									selected={increment === amount}
									label={String(amount)}
									onPress={() => setIncrement(amount)}
								/>
							))}
						</View>
					) : null}
					{exercise.progress ? (
						<PoText variant="meta13" tone="textSecondary">
							{template.program?.kind === "test"
								? "Test set: as many clean as you can. It sets your targets."
								: `Hit ${exercise.target ?? "the target"} on every set to move up · ${exercise.note}`}
						</PoText>
					) : null}
					{before !== null && exercise.unit !== "min" ? (
						<PoText variant="meta13" tone="textSuccess">
							{`Last time ${before}`}
						</PoText>
					) : null}
					<Segments total={exercise.sets} done={live.set} current={live.set} />
				</Card>
				<Card>
					<View style={styles.restRow}>
						<View style={styles.flex}>
							<PoText variant="row15">
								{resting ? "Resting" : exercise.restS ? "Rest after this set" : "No rest needed"}
							</PoText>
							<PoText variant="meta13" tone="textSecondary">
								{resting
									? "Breathe. Next set when the timer reaches 0:00."
									: exercise.restS
										? `${exercise.restS} s · starts when you tap Done`
										: "Go straight on"}
							</PoText>
						</View>
						{exercise.restS ? (
							<DotTimer
								ms={(resting ? restLeft : exercise.restS) * 1000}
								running={resting && !paused}
								color="blue"
								size="sm"
								label="Rest timer"
							/>
						) : null}
					</View>
					{resting ? (
						<View style={styles.stepper}>
							{[-15, 15].map((delta) => (
								<FilterChip
									key={delta}
									label={delta < 0 ? "−15 s" : "+15 s"}
									selected={false}
									onPress={() =>
										update((current) =>
											current?.restUntilMs
												? { ...current, restUntilMs: current.restUntilMs + delta * 1000 }
												: current,
										)
									}
								/>
							))}
						</View>
					) : null}
					{next ? (
						<View style={styles.next}>
							<ExerciseThumb name={next.name} photo={next.photo} size={44} radius={10} />
							<View>
								<PoText variant="eyebrow11" tone="textTertiary">
									Next
								</PoText>
								<PoText variant="row15">
									{next === exercise
										? `Set ${live.set + 2} · ${setsLabel(exercise)}`
										: `${next.name} · ${setsLabel(next)}`}
								</PoText>
							</View>
						</View>
					) : null}
				</Card>
				{!paused && !live.finishedSets ? (
					<View style={styles.stepper}>
						{live.set === 0 ? (
							<FilterChip
								label="Swap exercise"
								selected={false}
								onPress={() => setPicking("swap")}
							/>
						) : null}
						<FilterChip label="+ Exercise" selected={false} onPress={() => setPicking("add")} />
					</View>
				) : null}
				<ExercisePickerSheet
					visible={picking !== null}
					equipment={settings.equipment}
					onClose={() => setPicking(null)}
					onPick={(item) => {
						const replacing = picking === "swap";
						setPicking(null);
						setUndo(live);
						update((current) => {
							if (!current || current.startedAtMs !== live.startedAtMs || current.finishedSets)
								return current;
							const exercises = [...template.exercises];
							if (replacing) exercises[current.exercise] = quickExercise(item);
							else exercises.push(quickExercise(item));
							return {
								...current,
								snapshot: { ...template, exercises },
								draft: replacing ? null : current.draft,
							};
						});
					}}
				/>
			</ScrollView>
			<Footer>
				<PillButton
					label="Skip exercise"
					variant="secondary"
					style={styles.flex}
					disabled={paused || live.finishedSets}
					onPress={() => advance(false)}
				/>
				<PillButton
					label={
						live.finishedSets
							? "Review session"
							: resting
								? "Skip rest"
								: lastExercise && lastSet
									? "Done · finish"
									: exercise.unit === "min"
										? "Done"
										: "Done set"
					}
					style={styles.flex}
					disabled={paused && !live.finishedSets}
					onPress={() =>
						resting
							? update((current) => (current ? { ...current, restUntilMs: null } : current))
							: advance(true)
					}
				/>
			</Footer>
			<FinishSheet
				visible={finishing}
				live={live}
				template={template}
				progress={progress}
				onClose={() => setFinishing(false)}
			/>
			<HowToSheet
				target={howTo ? { ...exercise, line: plannedLine(exercise) } : null}
				onClose={() => setHowTo(false)}
			/>
		</TrainingScreen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	body: { gap: 12, paddingBottom: 12 },
	overlay: {
		position: "absolute",
		left: 16,
		right: 16,
		bottom: 16,
		flexDirection: "row",
		alignItems: "center",
	},
	chip: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 16,
		opacity: 0.9,
	},
	setRow: { flexDirection: "row", alignItems: "center" },
	stepper: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginLeft: "auto" },
	round: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	timed: { alignItems: "center", gap: 8 },
	restRow: { flexDirection: "row", alignItems: "center", gap: 16 },
	next: { flexDirection: "row", alignItems: "center", gap: 12 },
});
