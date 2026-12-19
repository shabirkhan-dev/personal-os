import { useAppLock } from "@/lib/security/app-lock";
import { visibleModule } from "@/modules/home/lib/live-priorities";
import { ActivitySheet, later } from "./activity-sheet";
import { fixedTime } from "../lib/activity";
import { type AgendaItem, rightNow as findNow } from "../lib/daily-math";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { PoText } from "@/components/ui/po-text";
import { formatMoney } from "@/lib/money";
import { useCalendar } from "@/modules/calendar/hooks/use-calendar";
import { useFinanceSummary } from "@/modules/finance";
import { clockOf, minutesOf } from "@/modules/home/lib/module-day";
import type { ModuleId } from "@/modules/onboarding/lib/options";
import { recordResult } from "../data/daily-actions";
import { useDailyToday } from "../hooks/use-daily";
import type { PlanModule } from "../lib/daily-model";
import { splitAtNow, type TimelineItem, todayTimeline } from "../lib/timeline";
import { dailyRoutes } from "../navigation";
import {
	AgendaRow,
	Card,
	CardHead,
	NowLine,
	type StatTile,
	StatTiles,
	UpNextCard,
} from "./daily-cards";
import { MinimumPicker } from "./minimum-picker";

export type DailyOverviewProps = {
	/** Opens a module's Home on Today. */
	onOpen: (module: ModuleId) => void;
	/** Shows a short message under the ask bar. */
	onNotice: (text: string) => void;
	/** Money is hidden (the eye on Overview). */
	amountsHidden?: boolean;
};

/** Earlier rows shown above Now before "Show earlier"; the rest fold away. */
const EARLIER_SHOWN = 2;

/**
 * The day on Overview: plan, close and sleep, what's on right now, the minimum day (when the
 * routine is on) and one Today timeline across every module, bills and personal events. It also
 * keeps today's result for the streak and the day's alarms scheduled.
 */
export function DailyOverview({ onOpen, amountsHidden = false }: DailyOverviewProps) {
	const { data, sources, now, today, log, agenda, saved, kept, total, streak } = useDailyToday();
	const { settings } = data;
	const locked = useAppLock(
		(state) => !state.hydrated || (state.settings.enabled && state.settings.privateModules),
	);
	const visible = (id: PlanModule) =>
		visibleModule(id, sources.modules, locked) && !(id === "finance" && amountsHidden);
	const calendar = useCalendar(today, today);
	const finance = useFinanceSummary();
	const [selected, setSelected] = useState<{ id: string; day: string } | null>(null);
	const activity =
		selected?.day === today
			? agenda.find((item) => item.id === selected.id && visible(item.module))
			: null;
	const select = (item: AgendaItem) => {
		if (item.id === "daily-sleep") dailyRoutes.sleep();
		else setSelected({ id: item.id, day: today });
	};
	const [showEarlier, setShowEarlier] = useState(false);
	const routine = sources.modules.includes("daily-life");
	// Keep today's result, so tomorrow's streak knows how today went.
	useEffect(() => {
		if (data.loading || !settings.setUp) return;
		recordResult(log, today, kept, total)?.catch((error: unknown) =>
			console.error("[daily] could not keep today's result", error),
		);
	}, [data.loading, settings.setUp, log, today, kept, total]);

	const open = (module: PlanModule) => {
		if (module === "daily-life") dailyRoutes.sleep();
		else onOpen(module);
	};

	const money =
		finance.leftToSpend === null
			? "No budget"
			: amountsHidden
				? "••••"
				: formatMoney(Math.round(finance.leftToSpend)).replace(/\.00$/, "");
	const tiles: StatTile[] = [
		...(routine && settings.setUp
			? [
					{
						label: "Minimum day",
						value: `${kept} of ${total}`,
						tone: total > 0 && kept >= total ? ("textSuccess" as const) : undefined,
						onPress: dailyRoutes.minimum,
					},
				]
			: []),
		{ label: "Streak", value: streak === 1 ? "1 day" : `${streak} days` },
		...(visibleModule("finance", sources.modules, locked)
			? [{ label: "Left to spend", value: money, onPress: () => onOpen("finance") }]
			: []),
	];

	const minuteNow = minutesOf(now);
	const timeline = todayTimeline(agenda, calendar.items, today, calendar.events).filter(
		(item) => item.link?.kind === "event" || visible(item.module),
	);
	const rightNow = findNow(
		timeline.filter((item) => !item.allDay),
		minuteNow,
		saved ? [] : (log?.later ?? []),
	);
	const calendarNow = timeline.find((item) => item.id === rightNow?.item.id)?.link;
	const { earlier, ahead } = splitAtNow(timeline, minuteNow);
	const folded = showEarlier ? 0 : Math.max(0, earlier.length - EARLIER_SHOWN);
	const openRow = (item: TimelineItem) => (item.link ? router.push("/calendar") : select(item));
	const row = (item: TimelineItem, past: boolean) => (
		<AgendaRow
			key={item.id}
			item={item}
			past={past}
			time={item.allDay ? "All day" : undefined}
			onPress={() => openRow(item)}
		/>
	);

	const detail = (() => {
		if (!rightNow) return "";
		const item = rightNow.item;
		const until = clockOf(item.minutes + item.length);
		if (item.module === "career" && /deep work|applications/i.test(item.title)) {
			const career = sources.career;
			return `Deep work until ${until}${career ? ` · ${career.appliedToday} of ${career.dailyTarget} sent` : ""}`;
		}
		return item.length > 0 ? `${item.detail} · until ${until}` : item.detail;
	})();

	return (
		<>
			{routine && !data.loading && !settings.setUp ? (
				<MinimumPicker settings={settings} sources={sources} />
			) : null}
			{rightNow ? (
				<UpNextCard
					now={rightNow}
					detail={detail}
					onStart={() => (calendarNow ? router.push("/calendar") : select(rightNow.item))}
					onLater={
						calendarNow || fixedTime(rightNow.item) || rightNow.item.activity?.state === "running"
							? null
							: () => later(rightNow.item.id)
					}
				/>
			) : null}
			{activity ? (
				<ActivitySheet
					key={activity.id}
					day={today}
					item={activity}
					now={now}
					open={() => open(activity.module)}
					close={() => setSelected(null)}
				/>
			) : null}
			<StatTiles tiles={tiles} />
			{timeline.length > 0 ? (
				<Card>
					<CardHead
						title="Today"
						right={`${timeline.filter((item) => item.done).length} of ${timeline.length} done`}
					/>
					<View>
						{folded > 0 ? (
							<Pressable
								accessibilityRole="button"
								onPress={() => setShowEarlier(true)}
								style={styles.earlier}
							>
								<PoText variant="meta13" tone="textLink">
									{`Show ${folded} earlier`}
								</PoText>
							</Pressable>
						) : null}
						{earlier.slice(folded).map((item) => row(item, true))}
						<NowLine minutes={minuteNow} />
						{ahead.map((item) => row(item, false))}
						{ahead.length === 0 ? (
							<PoText variant="meta13" tone="textTertiary" style={styles.earlier}>
								Nothing else planned today.
							</PoText>
						) : null}
					</View>
				</Card>
			) : null}
		</>
	);
}

const styles = StyleSheet.create({
	earlier: { paddingVertical: 8, paddingLeft: 64 },
});
