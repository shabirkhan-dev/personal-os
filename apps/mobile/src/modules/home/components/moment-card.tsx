import { useState } from "react";
import { useDailyToday } from "@/modules/daily/hooks/use-daily";
import { ActivitySheet } from "@/modules/daily/components/activity-sheet";
import { useAppLock } from "@/lib/security/app-lock";
import { minutesOf } from "../lib/module-day";
import { livePriorities, type Choice } from "../lib/live-priorities";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icons";
import { PoText } from "@/components/ui/po-text";
import { haptics } from "@/lib/haptics";
import type { ModuleId } from "@/modules/onboarding/lib/options";
import { usePoTheme } from "@/theme";
import { MOMENT_TITLES, type Moment, type MomentStep } from "../lib/day-moment";

const MOMENT_TONE = {
	morning: { tone: "statusCaution", tile: "statusCautionSubtle" },
	day: { tone: "accentDefault", tile: "accentSubtle" },
	evening: { tone: "statusSuccess", tile: "statusSuccessSubtle" },
	night: { tone: "accentDefault", tile: "accentSubtle" },
} as const;

/**
 * What matters in this part of the day, at the top of Overview: up to three rows, each with its
 * module's live line ("Next · Asr at 15:42", "Today · Navy and white").
 */
export function MomentCard({
	moment,
	steps,
	amountsHidden,
	status,
	onOpen,
}: {
	moment: Moment;
	steps: readonly MomentStep[];
	amountsHidden: boolean;
	status: Partial<Record<ModuleId, string>>;
	onOpen: (module: ModuleId) => void;
}) {
	const { colors } = usePoTheme();
	const { sources, agenda, now, today, saved, log, data } = useDailyToday();
	const [selection, setSelection] = useState<{ day: string; id: string } | null>(null);
	const locked = useAppLock(
		(state) => !state.hydrated || (state.settings.enabled && state.settings.privateModules),
	);
	const choices = livePriorities({
		enabled: sources.modules,
		locked,
		hideMoney: amountsHidden,
		now: minutesOf(now),
		steps,
		status,
		agenda,
		later: saved ? [] : (log?.later ?? []),
		briefed: !!log?.briefAt,
		closed: !!log?.closedAt,
	});
	const selected =
		selection?.day === today && choices.some((choice) => choice.blockId === selection.id)
			? agenda.find((row) => row.id === selection.id)
			: null;
	if (data.loading || data.error || choices.length === 0) return null;
	const { tone, tile } = MOMENT_TONE[moment];
	const head = MOMENT_TITLES[moment];

	const open = (step: Choice) => {
		haptics.tap();
		if (step.blockId) setSelection({ day: today, id: step.blockId });
		else if (step.href) router.push(step.href as Parameters<typeof router.push>[0]);
		else onOpen(step.module);
	};

	return (
		<View style={[styles.card, { backgroundColor: colors.bgSurface }]}>
			<View style={styles.head}>
				<PoText variant="eyebrow11" tone="textTertiary">
					{head.title.toUpperCase()}
				</PoText>
				<PoText variant="meta13" tone="textSecondary">
					Priorities from your schedule and progress
				</PoText>
			</View>
			{selected ? (
				<ActivitySheet
					key={selected.id}
					item={selected}
					day={today}
					now={now}
					close={() => setSelection(null)}
					open={() => onOpen(selected.module)}
				/>
			) : null}
			<View style={styles.grid}>
				{choices.map((step) => (
					<Pressable
						key={step.id}
						accessibilityRole="button"
						accessibilityLabel={`${step.title}. ${step.reason}`}
						onPress={() => open(step)}
						style={({ pressed }) => [
							styles.tile,
							{ backgroundColor: pressed ? colors.bgHover : colors.bgSubtle },
						]}
					>
						<View style={[styles.icon, { backgroundColor: colors[tile] }]}>
							<Icon name={step.icon} size={18} color={colors[tone]} />
						</View>
						<PoText variant="row15" numberOfLines={2}>
							{step.title}
						</PoText>
						<PoText variant="meta13" tone="textSecondary" numberOfLines={2}>
							{step.reason}
						</PoText>
					</Pressable>
				))}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	card: { gap: 12, padding: 14, borderRadius: 22 },
	head: { gap: 2, paddingHorizontal: 4 },
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
	tile: {
		flexBasis: "100%",
		flexGrow: 1,
		gap: 6,
		padding: 12,
		borderRadius: 18,
		minHeight: 68,
		paddingLeft: 62,
		justifyContent: "center",
	},
	icon: {
		position: "absolute",
		left: 12,
		top: 16,
		width: 36,
		height: 36,
		borderRadius: 12,
		alignItems: "center",
		justifyContent: "center",
	},
});
