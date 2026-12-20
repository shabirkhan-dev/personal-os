import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { useCollection } from "@/lib/db/collection";
import { useNow } from "@/lib/use-now";
import { sleepLogs } from "@/modules/daily/data/collections";
import { clockOf } from "@/modules/home/lib/module-day";
import { useOnboardingStore } from "@/modules/onboarding/store/onboarding-store";
import type { HealthData } from "../hooks/use-health";
import { TYPES, historyRows, timeline } from "../lib/timeline";

export function HealthHistory({ data }: { data: HealthData }) {
	const enabled = useOnboardingStore((s) => s.modules.includes("daily-life"));
	const sleep = useCollection(sleepLogs);
	const now = useNow();
	const [filter, setFilter] = useState<(typeof TYPES)[number] | "All">("All");
	const [days, setDays] = useState(30);
	const [query, setQuery] = useState("");
	const [limit, setLimit] = useState(20);
	const all = useMemo(
		() => timeline(data, enabled ? (sleep.data ?? []) : []),
		[data, sleep.data, enabled],
	);
	const rows = historyRows(all, now, days, filter, query);
	if (data.loading || (enabled && sleep.isPending))
		return <PoText variant="body15">Loading history…</PoText>;
	if (data.error || (enabled && sleep.error))
		return (
			<PoText variant="body15" tone="textDanger">
				Could not load the full history. Reopen to retry.
			</PoText>
		);
	return (
		<>
			<View style={styles.chips}>
				{[7, 30, 90, 0].map((d) => (
					<FilterChip
						key={d}
						label={d ? d + " days" : "All dates"}
						selected={d === days}
						onPress={() => {
							setDays(d);
							setLimit(20);
						}}
					/>
				))}
			</View>
			<View style={styles.chips}>
				{(["All", ...TYPES] as const).map((kind) => (
					<FilterChip
						key={kind}
						label={kind}
						selected={kind === filter}
						onPress={() => {
							setFilter(kind);
							setLimit(20);
						}}
					/>
				))}
			</View>
			<TextField
				label="Search history"
				placeholder="Name, note, source or date"
				value={query}
				onChangeText={(v) => {
					setQuery(v);
					setLimit(20);
				}}
			/>
			<PoText variant="meta13" tone="textSecondary">
				Through today · {rows.length} entries. Separate sources can describe the same night. Dose
				times are scheduled times.
			</PoText>
			{!rows.length ? (
				<PoText variant="body15">No matching entries. Try another date range or filter.</PoText>
			) : null}
			{rows.slice(0, limit).map((row, index) => (
				<View key={row.id} style={styles.row}>
					{row.day !== rows[index - 1]?.day ? <PoText variant="title18">{row.day}</PoText> : null}
					<PoText variant="row15">{row.title}</PoText>
					<PoText variant="meta13" tone="textSecondary">
						{row.minute === undefined ? "" : clockOf(row.minute) + " · "}
						{row.source}
					</PoText>
					{row.note ? <PoText variant="meta13">{row.note}</PoText> : null}
				</View>
			))}
			{rows.length > limit ? (
				<PillButton label="Show more" variant="secondary" onPress={() => setLimit(limit + 20)} />
			) : null}
		</>
	);
}
const styles = StyleSheet.create({
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	row: { gap: 5 },
});
