import { extend } from "../lib/extension";
import { ModePicker, emptyInput } from "./mode-picker";
import { contextFor, type Adjustment } from "../lib/modes";
import { ConstraintFields, type Constraints } from "./constraint-fields";
import { orderWarnings } from "../lib/constraints";
import { typicalMinutes } from "../lib/reflection";
import { refreshDraft } from "../lib/replan";
import { useCalendar } from "@/modules/calendar/hooks/use-calendar";
import { minutesOf } from "@/modules/home/lib/module-day";
import { todayTimeline } from "../lib/timeline";
import { fixedTime, protectedTime } from "../lib/activity";
import { collisions, propose, reconcilePlan } from "../lib/replan";
import { restoreDraft } from "../lib/routines";
import { CADENCES, type Routine, type PlanSnapshot, PRIORITIES } from "../lib/daily-model";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { FilterChip, Footer, ScreenTitle } from "@/components/module-ui";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { newId } from "@/lib/day";
import { haptics } from "@/lib/haptics";
import { clockOf } from "@/modules/home/lib/module-day";
import { usePoTheme } from "@/theme";
import { savePlan } from "../data/daily-actions";
import { useDailyToday } from "../hooks/use-daily";
import { draftPlan, freeGaps, hoursLabel, MODULE_LABELS, withDone } from "../lib/daily-math";
import { type Block, PLAN_MODULES, type PlanModule } from "../lib/daily-model";
import { readClock } from "../lib/parse-daily-line";
import { dailyAiMessage, useDailyAi } from "../services/daily-ai";
import { AgendaRow, Card } from "./daily-cards";
import { DailyScreen } from "./daily-screen";

type Draft = Constraints & {
	cadence: Routine["cadence"] | null;
	priority: (typeof PRIORITIES)[number];
	fixed: boolean;
	minimum: string;
	deadline: string;
	id: string | null;
	title: string;
	time: string;
	length: string;
	module: PlanModule;
};

/** Plan the day: drafted from the modules, every block editable, the free time called out. */
export function PlanScreen() {
	const daily = useDailyToday();
	const calendar = useCalendar(daily.today, daily.today);
	const { later, extend: extension } = useLocalSearchParams<{ later?: string; extend?: string }>();
	if (daily.data.loading || calendar.loading || daily.data.error)
		return (
			<DailyScreen>
				<PoText variant="body15">
					{daily.data.error ? "Couldn’t load your plan. Reopen to retry." : "Loading your day…"}
				</PoText>
			</DailyScreen>
		);
	return (
		<PlanEditor
			key={daily.today}
			daily={daily}
			calendar={calendar}
			later={later}
			extension={extension}
		/>
	);
}

function PlanEditor({
	daily,
	calendar,
	later,
	extension,
}: {
	daily: ReturnType<typeof useDailyToday>;
	calendar: ReturnType<typeof useCalendar>;
	later: string | undefined;
	extension: string | undefined;
}) {
	const { colors } = usePoTheme();
	const { data, sources, now, today, saved, log } = daily;
	const [original] = useState(saved?.createdAt);
	const stale = original !== saved?.createdAt;
	const [edited, setEdited] = useState<PlanSnapshot | null>(null);
	const { blocks, routines } = edited ?? daily;
	const [previous, setPrevious] = useState<PlanSnapshot | null>(null);
	const setBlocks = (change: Block[] | ((value: Block[]) => Block[]), nextRoutines = routines) => {
		setPrevious({ blocks, routines });
		setEdited({
			blocks: typeof change === "function" ? change(blocks) : change,
			routines: nextRoutines,
		});
	};
	const [input, setInput] = useState(emptyInput);
	const [mode, setMode] = useState<Adjustment>("Catch up");
	const [target, setTarget] = useState(extension ?? later);
	const [preview, setPreview] = useState(Boolean(target));
	const [saving, setSaving] = useState(false);
	const appointments = todayTimeline([], calendar.items, today, calendar.events).filter(
		(row) => !row.allDay && !row.done,
	);
	const [draft, setDraft] = useState<Draft | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [designing, setDesigning] = useState(false);
	const [wishes, setWishes] = useState("");
	const [thinking, setThinking] = useState(false);
	const ai = useDailyAi();
	const items = withDone(blocks, sources, log?.activities);
	const suggestion =
		extension && target
			? extend(blocks, items, appointments, target, minutesOf(now), data.settings)
			: propose(
					blocks,
					items,
					appointments,
					data.settings,
					minutesOf(now),
					mode,
					target,
					contextFor(mode, input),
				);
	const conflicts = collisions(
		items.filter((item) => !item.done && item.activity?.state !== "skipped"),
		appointments,
	);
	conflicts.push(...orderWarnings(items));
	const typical = draft?.id ? typicalMinutes(data.logs, draft.id, today) : null;
	const selected = items.find((item) => item.id === draft?.id);
	const gaps = freeGaps(
		[...items.filter((item) => item.activity?.state !== "skipped"), ...appointments],
		data.settings,
	);
	const biggest = [...gaps].sort((a, b) => b.to - b.from - (a.to - a.from))[0];

	const edit = (block: Block) => {
		if (protectedTime(block)) {
			setNotice("This time comes from its module. Change it there to keep both schedules aligned.");
			return;
		}
		setNotice(null);
		setDraft({
			id: block.id,
			place: block.place ?? "",
			demand: block.demand ?? null,
			preparation: String(block.preparation ?? ""),
			recovery: String(block.recovery ?? ""),
			after: block.after ?? "",
			cadence: null,
			priority: block.priority ?? "Important",
			fixed: fixedTime(block),
			minimum: block.minimumLength ? String(block.minimumLength) : "",
			deadline: block.deadline !== undefined ? clockOf(block.deadline) : "",
			title: block.title,
			time: clockOf(block.minutes),
			length: String(block.length),
			module: block.module,
		});
	};
	const apply = () => {
		if (!draft) return;
		const minutes = readClock(draft.time, false);
		const title = draft.title.trim();
		if (minutes === null || !title) {
			setNotice("Give the block a name and a time like 14:30.");
			return;
		}
		const preparation = Number(draft.preparation);
		const recovery = Number(draft.recovery);
		const length = Number(draft.length);
		if (
			[preparation, recovery].some((n) => !Number.isInteger(n) || n < 0 || n > 180) ||
			minutes < preparation ||
			minutes + length + recovery > 1440
		) {
			setNotice("Use 0–180 minutes for each buffer and keep both within today.");
			return;
		}
		const minimum = Number(draft.minimum || draft.length);
		const deadline = draft.deadline.trim() ? readClock(draft.deadline, false) : undefined;
		if (
			!Number.isInteger(length) ||
			length < 1 ||
			length > 600 ||
			!Number.isInteger(minimum) ||
			minimum < 1 ||
			minimum > length ||
			deadline === null ||
			minutes + length > 1440
		) {
			setNotice("Use 1–600 minutes, a minimum no longer than the block, and times within today.");
			return;
		}
		const next: Block = {
			id: draft.id ?? newId(),
			...(draft.demand ? { demand: draft.demand } : {}),
			...(draft.place.trim() ? { place: draft.place.trim().slice(0, 60) } : {}),
			...(draft.after ? { after: draft.after } : {}),
			...(preparation ? { preparation } : {}),
			...(recovery ? { recovery } : {}),
			priority: draft.priority,
			fixed: draft.fixed,
			...(draft.minimum ? { minimumLength: minimum } : {}),
			...(deadline !== undefined ? { deadline } : {}),
			minutes,
			length,
			title,
			detail: `${MODULE_LABELS[draft.module]} · ${length >= 60 ? hoursLabel(length) : `${length} min`}`,
			module: draft.module,
		};
		const { after: _todayOnly, ...repeated } = next;
		const nextRoutines =
			draft.cadence && next.module === "daily-life"
				? [
						...routines.filter((rule) => rule.block.id !== next.id),
						{ block: repeated, cadence: draft.cadence, weekday: now.getDay() },
					]
				: routines;
		setBlocks(
			(list) =>
				[...list.filter((item) => item.id !== next.id), next].sort((a, b) => a.minutes - b.minutes),
			nextRoutines,
		);
		setDraft(null);
		setNotice(null);
	};

	const use = () => {
		if (saving || stale) return;
		setSaving(true);
		savePlan(
			today,
			{
				blocks: reconcilePlan(blocks, draftPlan(sources, data.settings), minutesOf(now)),
				routines,
			},
			{ blocks: daily.blocks, routines: daily.routines },
			original,
		)
			.then(() => {
				haptics.success();
				router.back();
			})
			.catch((error: unknown) => {
				setSaving(false);
				console.error("[daily] could not save the plan", error);
				setNotice("Couldn't save on this phone. Try again.");
			});
	};

	return (
		<DailyScreen
			action={{
				icon: "Line/Plus",
				label: "Add a block",
				onPress: () =>
					setDraft({
						id: null,
						place: "",
						demand: null,
						preparation: "",
						recovery: "",
						after: "",
						cadence: null,
						priority: "Important",
						fixed: false,
						minimum: "",
						deadline: "",
						title: "",
						time: clockOf(Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30),
						length: "30",
						module: "daily-life",
					}),
			}}
		>
			<ScreenTitle
				eyebrow={
					saved
						? "Your plan · tap a block to change it"
						: "Drafted from your modules · review before saving"
				}
				title="Plan the day"
			/>
			<Card tone="accent">
				<PoText variant="title18">
					{target ? (extension ? "Extend this block" : "Find a later time") : "Adjust my day"}
				</PoText>
				<PoText variant="meta13" tone="textSecondary">
					Keep appointments, fixed blocks, task order and buffers in place. Shorten only where you
					set a minimum. Changes stay here until you save.
				</PoText>
				{!target ? (
					<ModePicker
						mode={mode}
						input={input}
						change={(value, fields) => {
							setMode(value);
							setInput(fields);
							setPreview(false);
						}}
					/>
				) : null}
				{preview ? (
					<>
						{suggestion.changes.map((line, index) => (
							<PoText key={index} variant="body15">
								{line}
							</PoText>
						))}
						{suggestion.unresolved.map((line, index) => (
							<PoText key={index} variant="meta13" tone="textWarning">
								{line}
							</PoText>
						))}
						{!suggestion.changes.length && !suggestion.unresolved.length ? (
							<PoText variant="meta13">No flexible blocks need moving.</PoText>
						) : null}
						{suggestion.changes.length ? (
							<PillButton
								label="Apply to draft"
								onPress={() => {
									setBlocks(suggestion.blocks);
									setPreview(false);
									setTarget(undefined);
								}}
							/>
						) : null}
						<PillButton
							label="Keep original"
							variant="secondary"
							onPress={() => {
								setPreview(false);
								setTarget(undefined);
							}}
						/>
					</>
				) : (
					<PillButton
						label="Preview changes"
						variant="secondary"
						onPress={() => setPreview(true)}
					/>
				)}
				{saved?.previous ? (
					<PillButton
						label="Preview previous save"
						variant="secondary"
						onPress={() => {
							if (!saved.previous) return;
							const restored = restoreDraft(
								saved.previous,
								blocks,
								(log?.activities ?? []).map((item) => item.id),
								draftPlan(sources, data.settings),
								minutesOf(now),
							);
							setBlocks(restored.blocks, restored.routines);
							setTarget(undefined);
							setPreview(false);
							setNotice(
								"Previous plan loaded into the draft. Tracked activities and live commitments stay in place.",
							);
						}}
					/>
				) : null}
				{previous ? (
					<PillButton
						label="Undo last edit"
						variant="ghost"
						onPress={() => {
							setEdited(previous);
							setPrevious(null);
							setPreview(false);
						}}
					/>
				) : null}
			</Card>
			{stale ? (
				<PoText variant="body15" tone="textDanger">
					This plan changed on another screen. Reopen it before saving.
				</PoText>
			) : null}
			{conflicts.map((line, index) => (
				<PoText key={index} variant="meta13" tone="textWarning">
					{line}
				</PoText>
			))}
			{appointments.length ? (
				<Card>
					<PoText variant="row15">Reserved on your calendar</PoText>
					{appointments.map((item) => (
						<AgendaRow key={item.id} item={item} />
					))}
				</Card>
			) : null}
			<Card>
				{items.map((item) => (
					<AgendaRow key={item.id} item={item} onPress={() => edit(item)} />
				))}
			</Card>
			{routines.length ? (
				<Card>
					<PoText variant="row15">Repeating personal routines</PoText>
					<PoText variant="meta13">
						Removing a block from today leaves future days unchanged. Stop a routine here and save
						to end future repeats.
					</PoText>
					{routines.map((rule) => (
						<View key={rule.block.id} style={styles.free}>
							<PoText variant="body15">
								{rule.block.title} · {clockOf(rule.block.minutes)} ·{" "}
								{rule.cadence === "Weekly"
									? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
											rule.weekday
										]
									: rule.cadence}
							</PoText>
							<PillButton
								label={`Stop repeating ${rule.block.title}`}
								variant="secondary"
								onPress={() =>
									setBlocks(
										blocks,
										routines.filter((other) => other.block.id !== rule.block.id),
									)
								}
							/>
						</View>
					))}
				</Card>
			) : null}
			{biggest ? (
				<View style={[styles.free, { backgroundColor: colors.statusSuccessSubtle }]}>
					<PoText variant="eyebrow11" tone="textSuccess">
						{`${hoursLabel(biggest.to - biggest.from)} free · ${clockOf(biggest.from)} to ${clockOf(biggest.to)}`}
					</PoText>
					<PoText variant="meta13">
						Left open on purpose. A walk, reading, or nothing at all.
					</PoText>
				</View>
			) : null}
			{notice ? (
				<PoText variant="meta13" tone="textSecondary">
					{notice}
				</PoText>
			) : null}
			<PillButton
				label="Design my day with AI"
				variant="secondary"
				onPress={() => setDesigning(true)}
			/>
			<Footer>
				<PillButton
					label="Refresh"
					variant="secondary"
					style={styles.flex}
					onPress={() => {
						haptics.tap();
						const live = draftPlan(sources, data.settings);
						setBlocks(refreshDraft(items, live, live));
						setPreview(false);
						setTarget(undefined);
					}}
				/>
				<PillButton
					label={saving ? "Saving…" : "Use this plan"}
					disabled={stale || saving || thinking || preview}
					style={styles.flex}
					onPress={use}
				/>
			</Footer>

			<Sheet visible={designing} title="Design my day" onClose={() => setDesigning(false)}>
				<View style={styles.sheet}>
					<PoText variant="meta13" tone="textSecondary">
						{ai.available
							? "Your fixed blocks and linked routines stay in place. Review suggested additions before saving."
							: "Sign in or add your own AI key to design your day with AI. You can still add and move blocks yourself."}
					</PoText>
					{ai.available ? (
						<>
							<TextField
								label="What does today need?"
								value={wishes}
								onChangeText={setWishes}
								placeholder="Study 2 hours, gym at 6, family dinner at 9"
								multiline
							/>
							<PillButton
								label={thinking ? "Designing…" : "Design it"}
								disabled={thinking}
								onPress={() => {
									setThinking(true);
									setNotice(null);
									ai.designDay({
										wakeAt: data.settings.wakeAt,
										bedAt: data.settings.bedAt,
										blocks,
										notes: wishes,
									})
										.then((day) => {
											haptics.success();
											setBlocks(
												refreshDraft(
													items,
													day.blocks.map((block) => ({
														id: newId(),
														minutes: block.minutes,
														length: block.length,
														title: block.title,
														detail:
															block.detail ||
															`${MODULE_LABELS[block.module]} · ${block.length >= 60 ? hoursLabel(block.length) : `${block.length} min`}`,
														module: block.module,
													})),
													draftPlan(sources, data.settings),
												),
											);
											setDesigning(false);
											setNotice(day.note || "Here's a draft. Change anything, then use it.");
										})
										.catch((error: unknown) => {
											console.warn("[daily] day design failed", error);
											setNotice(dailyAiMessage(error));
											setDesigning(false);
										})
										.finally(() => setThinking(false));
								}}
							/>
						</>
					) : null}
				</View>
			</Sheet>

			<Sheet
				visible={draft !== null}
				title={draft?.id ? "Change block" : "Add a block"}
				onClose={() => setDraft(null)}
				action={{ label: "Done", onPress: apply }}
			>
				{draft ? (
					<View style={styles.sheet}>
						{notice ? (
							<PoText variant="meta13" tone="textWarning">
								{notice}
							</PoText>
						) : null}
						<TextField
							label="What"
							value={draft.title}
							onChangeText={(title) => setDraft({ ...draft, title })}
							placeholder="Walk by the river"
						/>
						<TextField
							label="Starts"
							value={draft.time}
							onChangeText={(time) => setDraft({ ...draft, time })}
							placeholder="14:30"
							keyboardType="numbers-and-punctuation"
						/>
						<TextField
							label="Length"
							value={draft.length}
							onChangeText={(length) => setDraft({ ...draft, length })}
							keyboardType="number-pad"
							suffix="min"
						/>
						{typical ? (
							<PillButton
								label={`Use ${typical.minutes} min · median of ${typical.count} sessions`}
								variant="secondary"
								onPress={() => setDraft({ ...draft, length: String(typical.minutes) })}
							/>
						) : null}
						<View style={styles.chips}>
							{PRIORITIES.map((priority) => (
								<FilterChip
									key={priority}
									label={priority}
									selected={draft.priority === priority}
									onPress={() => setDraft({ ...draft, priority })}
								/>
							))}
						</View>
						<FilterChip
							label="Keep this time fixed"
							selected={draft.fixed}
							onPress={() => setDraft({ ...draft, fixed: !draft.fixed })}
						/>
						<TextField
							label="Shortest useful length (optional)"
							value={draft.minimum}
							keyboardType="number-pad"
							suffix="min"
							onChangeText={(minimum) => setDraft({ ...draft, minimum })}
						/>
						<TextField
							label="Finish by (optional)"
							value={draft.deadline}
							placeholder="17:00"
							onChangeText={(deadline) => setDraft({ ...draft, deadline })}
						/>
						<View style={styles.chips}>
							{PLAN_MODULES.map((module) => (
								<FilterChip
									key={module}
									label={MODULE_LABELS[module]}
									selected={draft.module === module}
									onPress={() => setDraft({ ...draft, module })}
								/>
							))}
						</View>
						<ConstraintFields
							draft={draft}
							blocks={blocks}
							change={(values) => setDraft({ ...draft, ...values })}
						/>
						{draft.module === "daily-life" ? (
							<>
								<PoText variant="row15">Apply these details to</PoText>
								<View style={styles.chips}>
									<FilterChip
										label="Today only"
										selected={!draft.cadence}
										onPress={() => setDraft({ ...draft, cadence: null })}
									/>
									{CADENCES.map((cadence) => (
										<FilterChip
											key={cadence}
											label={cadence}
											selected={draft.cadence === cadence}
											onPress={() => setDraft({ ...draft, cadence })}
										/>
									))}
								</View>
								<PoText variant="meta13">
									Today only keeps any existing repeat schedule. Weekly repeats on this day of the
									week.
								</PoText>
							</>
						) : null}
						{draft.id && !selected?.activity ? (
							<PillButton
								label="Remove from today"
								variant="ghost"
								onPress={() => {
									setBlocks((list) => list.filter((item) => item.id !== draft.id));
									setDraft(null);
								}}
							/>
						) : null}
					</View>
				) : null}
			</Sheet>
		</DailyScreen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	free: { gap: 4, padding: 16, borderRadius: 16 },
	sheet: { gap: 12 },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
