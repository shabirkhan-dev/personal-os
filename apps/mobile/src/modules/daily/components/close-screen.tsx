import { carryBlocks, carryOptions, daySummary } from "../lib/reflection";
import { textStyles } from "@personal-os/tokens";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Footer, ScreenTitle } from "@/components/module-ui";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { formatMoney } from "@/lib/money";
import { haptics } from "@/lib/haptics";
import { useFinanceSummary } from "@/modules/finance";
import { clockOf, minutesOf } from "@/modules/home/lib/module-day";
import { toTextStyle, usePoTheme } from "@/theme";
import { closeDay, toggleTick } from "../data/daily-actions";
import { useDailyToday } from "../hooks/use-daily";
import { minimumModule, minimumState, minimumTitle } from "../lib/daily-math";
import { Card, CardHead, CheckRow, MODULE_TONES } from "./daily-cards";
import { DailyScreen } from "./daily-screen";

const inputStyle = toTextStyle(textStyles.body15);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Close the day: the minimum day's result, every module's line, energy, one good thing, tomorrow. */
export function CloseScreen() {
	const day = useDailyToday();
	if (day.data.loading || day.data.error)
		return (
			<DailyScreen>
				<PoText variant="meta13">
					{day.data.error ? "Couldn’t load today. Reopen to retry." : "Loading your day…"}
				</PoText>
			</DailyScreen>
		);
	return <Reflection key={day.today} day={day} />;
}
function Reflection({ day }: { day: ReturnType<typeof useDailyToday> }) {
	const { colors } = usePoTheme();
	const { data, sources, now, today, log, kept, total, streak, agenda } = day;
	const [excludedTimes, setExcluded] = useState(() => log?.excludedTimes ?? []);
	const timed = agenda.filter(
		(item) =>
			item.activity?.state === "completed" &&
			item.activity.elapsed >= 60000 &&
			item.activity.elapsed <= 600 * 60000,
	);
	const [carry, setCarry] = useState(() => log?.carry?.map((item) => item.id) ?? []);
	const [saveError, setError] = useState(false);
	const options = carryOptions(agenda);
	const summary = daySummary(agenda, now.getTime());
	const finance = useFinanceSummary();
	const [energy, setEnergy] = useState<number | null>(log?.energy ?? null);
	const [good, setGood] = useState(log?.good ?? "");
	const [saving, setSaving] = useState(false);
	const all = total > 0 && kept >= total;
	const fajr = sources.faith ? sources.extra.faith.fajr : null;

	const close = () => {
		setSaving(true);
		closeDay(today, { energy, good, kept, total, excludedTimes, carry: carryBlocks(agenda, carry) })
			.then(() => {
				haptics.success();
				router.back();
			})
			.catch((error: unknown) => {
				setError(true);
				console.error("[daily] could not close the day", error);
				setSaving(false);
			});
	};

	return (
		<DailyScreen>
			<ScreenTitle
				eyebrow={`${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]} · ${clockOf(minutesOf(now))} · 2 minutes`}
				title="How did today go?"
			/>
			<Card tone={all ? "success" : undefined}>
				<View style={styles.result}>
					<PoText variant="display36" tone={all ? "textPrimary" : "textPrimary"}>
						{`${kept} of ${total}`}
					</PoText>
					<PoText variant="row15" tone={all ? "textSuccess" : "textSecondary"}>
						{all ? "minimum day kept" : "minimum day so far"}
					</PoText>
				</View>
				<PoText variant="meta13" tone={all ? "textSuccess" : "textSecondary"}>
					{all
						? `⚡ ${streak}-day streak · never miss twice`
						: "One miss is fine. Never miss twice: tomorrow's minimum day matters most."}
				</PoText>
			</Card>
			<Card>
				<CardHead title="Your plan" />
				<PoText variant="body15">{`${summary.finished} of ${summary.total} finished · ${summary.partial} partial · ${summary.skipped} skipped`}</PoText>
				{summary.tracked > 0 ? (
					<PoText
						variant="meta13"
						tone="textSecondary"
					>{`Timed blocks · ${summary.tracked} min tracked vs ${summary.planned} min planned`}</PoText>
				) : null}
				{timed.length ? (
					<>
						<PoText variant="row15">Use these times for future estimates</PoText>
						<PoText variant="meta13" tone="textSecondary">
							Uncheck a session if you left the timer running. Your history stays intact.
						</PoText>
						{timed.map((item) => (
							<CheckRow
								key={item.id}
								label={item.title}
								value={Math.round((item.activity?.elapsed ?? 0) / 60000) + " min"}
								done={!excludedTimes.includes(item.id)}
								tone="textSecondary"
								onPress={() =>
									setExcluded((ids) =>
										ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id],
									)
								}
							/>
						))}
					</>
				) : null}
				{options.length ? (
					<>
						<PoText variant="row15">Carry into tomorrow’s draft</PoText>
						<PoText variant="meta13" tone="textSecondary">
							Select unfinished personal blocks. They’ll keep their times with no deadline.
						</PoText>
						{options.map((item) => (
							<CheckRow
								key={item.id}
								label={item.title}
								value={clockOf(item.minutes)}
								done={carry.includes(item.id)}
								tone="textSecondary"
								onPress={() =>
									setCarry((ids) =>
										ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id],
									)
								}
							/>
						))}
					</>
				) : null}
			</Card>
			<Card>
				<CardHead title="Across your modules" />
				{data.settings.minimum.map((id) => {
					const state = minimumState(id, sources, log);
					const owner = minimumModule(id);
					const own = owner === "daily-life";
					return (
						<CheckRow
							key={id}
							label={minimumTitle(id, sources, data.settings)}
							value={state.done ? (state.value === "✓" ? "Done" : state.value) : state.value}
							done={state.done}
							tone={MODULE_TONES[owner] === "textPrimary" ? "textSecondary" : MODULE_TONES[owner]}
							{...(own
								? {
										onPress: () =>
											void toggleTick(today, id).catch((error: unknown) =>
												console.error("[daily] could not save", error),
											),
									}
								: {})}
						/>
					);
				})}
				{sources.modules.includes("finance") ? (
					<CheckRow
						label="Spent"
						value={formatMoney(finance.spentToday).replace(/\.00$/, "")}
						done
						tone="textSuccess"
						valueTone="textSecondary"
					/>
				) : null}
			</Card>
			<Card>
				<PoText variant="eyebrow11" tone="textTertiary">
					Energy today
				</PoText>
				<View style={styles.energy}>
					{[1, 2, 3, 4, 5].map((value) => {
						const on = energy === value;
						return (
							<Pressable
								key={value}
								accessibilityRole="radio"
								accessibilityState={{ selected: on }}
								accessibilityLabel={`Energy ${value} of 5`}
								onPress={() => {
									haptics.select();
									setEnergy(value);
								}}
								style={[
									styles.score,
									on
										? { backgroundColor: colors.accentSubtle }
										: { backgroundColor: colors.bgSubtle },
								]}
							>
								<PoText variant="row15" tone={on ? "accentDefault" : "textTertiary"}>
									{value}
								</PoText>
							</Pressable>
						);
					})}
				</View>
				<PoText variant="eyebrow11" tone="textTertiary">
					One good thing
				</PoText>
				<TextInput
					value={good}
					onChangeText={(text) => setGood(text.slice(0, 200))}
					placeholder="Held a 25-second wall handstand"
					placeholderTextColor={colors.textTertiary}
					style={[
						inputStyle,
						styles.input,
						{ backgroundColor: colors.bgSubtle, color: colors.textPrimary },
					]}
				/>
			</Card>
			<Card>
				<PoText variant="eyebrow11" tone="textTertiary">
					Tomorrow starts with
				</PoText>
				<View style={styles.tomorrow}>
					<View style={[styles.bar, { backgroundColor: colors.textPrimary }]} />
					<View style={styles.flex}>
						<PoText variant="row15">
							{fajr
								? `Fajr at ${clockOf(fajr.minutes)}`
								: `Wake at ${clockOf(data.settings.wakeAt)}`}
						</PoText>
						<PoText variant="meta13" tone="textTertiary">
							{`${fajr && data.settings.alarms.fajr ? "Alarm on · " : ""}in bed by ${clockOf(data.settings.bedAt)}`}
						</PoText>
					</View>
				</View>
			</Card>
			{saveError ? (
				<PoText variant="meta13" tone="textDanger">
					Couldn’t save. Please try again.
				</PoText>
			) : null}
			<Footer>
				<PillButton
					label="Not now"
					variant="secondary"
					style={styles.flex}
					onPress={() => router.back()}
				/>
				<PillButton
					label={saving ? "Saving…" : "Close the day"}
					disabled={saving}
					style={styles.flex}
					onPress={close}
				/>
			</Footer>
		</DailyScreen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	result: { flexDirection: "row", alignItems: "baseline", gap: 12 },
	energy: { flexDirection: "row", gap: 8 },
	score: {
		flex: 1,
		height: 40,
		borderRadius: 12,

		alignItems: "center",
		justifyContent: "center",
	},
	input: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16 },
	tomorrow: { flexDirection: "row", alignItems: "center", gap: 12 },
	bar: { width: 3, height: 32, borderRadius: 2 },
});
