import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PillButton } from "@/components/ui/pill-button";
import { Sheet } from "@/components/ui/sheet";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { formatMoney } from "@/lib/money";
import { useFoodToday } from "../hooks/use-food";
import { savePlan } from "../data/food-actions";
import { SLOT_LABELS, SLOTS, type Slot } from "../lib/food-model";
import { adaptDay, terms } from "../lib/adapt-day";

export function AdaptDaySheet({ close }: { close: () => void }) {
	const { data, week, today, plan, weekId } = useFoodToday();
	const [day, setDay] = useState(today);
	const [slots, setSlots] = useState<Slot[]>(() =>
		data.settings.meals.length ? data.settings.meals : [...SLOTS],
	);
	const [cap, setCap] = useState("");
	const [avoid, setAvoid] = useState("");
	const [pantry, setPantry] = useState("");
	const [seed, setSeed] = useState(0);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);
	const [original] = useState(plan?.createdAt);
	const locked = data.meals
		.filter((item) => item.day === day && !item.planned)
		.map((item) => item.slot);
	const current = plan?.days.find((item) => item.day === day) ?? { day, meals: [] };
	const preview = adaptDay({
		day: current,
		slots,
		locked,
		recipes: data.myRecipes,
		states: data.recipes,
		cap: cap.trim() ? Number(cap) : null,
		avoid: terms(avoid),
		pantry: terms(pantry),
		seed,
	});
	const warnings = preview.warnings;
	if (cap.trim() && (!Number.isFinite(Number(cap)) || Number(cap) <= 0))
		warnings.push("Enter a positive daily cap.");
	if (plan?.createdAt !== original || day < today || !week.includes(day))
		warnings.push("The plan or day changed. Reopen this preview.");
	const save = async () => {
		if (warnings.length || busy) return;
		setBusy(true);
		try {
			const days = week.map((date) =>
				date === day
					? preview.day
					: (plan?.days.find((item) => item.day === date) ?? { day: date, meals: [] }),
			);
			await savePlan(weekId, days);
			close();
		} catch {
			setError(true);
		} finally {
			setBusy(false);
		}
	};
	return (
		<Sheet
			visible
			title="Adapt one day"
			onClose={close}
			action={{
				label: busy ? "Saving…" : "Use these meals",
				disabled: busy || !!warnings.length || !!data.error || data.loading,
				onPress: () => void save(),
			}}
		>
			<View style={styles.body}>
				<View style={styles.row}>
					{week
						.filter((date) => date >= today)
						.map((date) => (
							<FilterChip
								key={date}
								label={date === today ? "Today" : date.slice(5)}
								selected={day === date}
								onPress={() => setDay(date)}
							/>
						))}
				</View>
				<PoText variant="meta13">
					Replace selected meals with one serving each. Logged meals and unselected slots stay
					unchanged.
				</PoText>
				<View style={styles.row}>
					{SLOTS.filter((slot) => !locked.includes(slot)).map((slot) => (
						<FilterChip
							key={slot}
							label={SLOT_LABELS[slot]}
							selected={slots.includes(slot)}
							onPress={() =>
								setSlots(slots.includes(slot) ? slots.filter((s) => s !== slot) : [...slots, slot])
							}
						/>
					))}
				</View>
				<TextField
					label="At home, separated by commas"
					value={pantry}
					onChangeText={setPantry}
					placeholder="rice, eggs"
				/>
				<TextField
					label="Avoid these words"
					value={avoid}
					onChangeText={setAvoid}
					placeholder="fish, cheese"
				/>
				<PoText variant="meta13" tone="textWarning">
					This preview matches recipe text only. Check ingredients and labels for allergies. Kept
					meals are unchanged.
				</PoText>
				<TextField
					label="Daily recipe cost cap (optional)"
					value={cap}
					onChangeText={setCap}
					keyboardType="decimal-pad"
				/>
				<PoText variant="row15">Estimated recipe cost · {formatMoney(preview.cost)}</PoText>
				<PoText variant="meta13">
					Includes kept recipes. Missing costs are excluded from the estimate. A cap requires known
					costs.
				</PoText>
				{preview.notes.map((note, index) => (
					<PoText key={index} variant="meta13">
						{note}
					</PoText>
				))}
				{warnings.map((w) => (
					<PoText key={w} variant="meta13" tone="textWarning">
						{w}
					</PoText>
				))}
				<PillButton
					label="Try other recipes"
					variant="secondary"
					onPress={() => setSeed(seed + 1)}
				/>
				{error || data.error ? (
					<PoText variant="meta13" tone="textDanger">
						Could not load or save. Reopen to retry.
					</PoText>
				) : null}
			</View>
		</Sheet>
	);
}
const styles = StyleSheet.create({
	body: { gap: 12 },
	row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
});
