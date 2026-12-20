import { router } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Sheet } from "@/components/ui/sheet";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { clockOf } from "@/modules/home/lib/module-day";
import { changeActivity } from "../data/daily-actions";
import { type ActivityState, elapsedMs, fixedTime } from "../lib/activity";
import type { AgendaItem } from "../lib/daily-math";

export function later(id: string) {
	router.push({ pathname: "/daily/plan", params: { later: id } });
}

export function ActivitySheet({
	item,
	day,
	now,
	close,
	open,
}: {
	item: AgendaItem;
	day: string;
	now: Date;
	close: () => void;
	open: () => void;
}) {
	const activity = item.activity;
	const [reason, setReason] = useState(activity?.reason ?? "");
	const busy = useRef(false);
	const [error, setError] = useState(false);
	const change = async (state: ActivityState | "reset") => {
		if (busy.current) return;
		busy.current = true;
		try {
			await changeActivity(
				day,
				item.id,
				state,
				state === "skipped" || state === "partial" ? reason : "",
			);
			close();
		} catch {
			setError(true);
		} finally {
			busy.current = false;
		}
	};
	const action = (label: string, state: ActivityState | "reset", primary = false) => (
		<PillButton
			label={label}
			variant={primary ? "primary" : "secondary"}
			onPress={() => void change(state)}
		/>
	);
	return (
		<Sheet visible title={item.title} onClose={close}>
			<View style={styles.body}>
				<PoText variant="body15">{`${clockOf(item.minutes)} · ${item.length} min planned${activity ? ` · ${Math.floor(elapsedMs(activity, now.getTime()) / 60000)} min tracked · ${activity.state}` : ""}`}</PoText>
				{item.module !== "daily-life" ? (
					<>
						<PoText variant="meta13" tone="textSecondary">
							These controls update your day plan only. Log the activity in its own module.
						</PoText>
						<PillButton
							label="Open module"
							variant="secondary"
							onPress={() => {
								close();
								open();
							}}
						/>
					</>
				) : null}
				{item.sourceDone ? (
					<PoText variant="meta13">Completed in its module.</PoText>
				) : item.done || activity?.state === "skipped" ? (
					<>
						{activity?.reason ? <PoText variant="meta13">{activity.reason}</PoText> : null}
						{action("Reopen block", "reset")}
					</>
				) : (
					<>
						{activity?.state === "running"
							? action("Pause", "paused", true)
							: action(activity ? "Resume" : "Start", "running", true)}
						{action("Finish block", "completed")}
						{!fixedTime(item) && activity?.state === "running" ? (
							<PillButton
								label="Preview 15 more minutes"
								variant="secondary"
								onPress={() => {
									close();
									router.push({ pathname: "/daily/plan", params: { extend: item.id } });
								}}
							/>
						) : null}
						{!fixedTime(item) && activity?.state !== "running" ? (
							<PillButton
								label="Find a later time"
								variant="secondary"
								onPress={() => {
									close();
									later(item.id);
								}}
							/>
						) : null}
						<TextField label="What changed? (optional)" value={reason} onChangeText={setReason} />
						{action("Partly done", "partial")}
						{action("Skip today", "skipped")}
					</>
				)}
				{error ? (
					<PoText variant="meta13" tone="textDanger">
						Couldn’t save. Try again.
					</PoText>
				) : null}
			</View>
		</Sheet>
	);
}
const styles = StyleSheet.create({ body: { gap: 12 } });
