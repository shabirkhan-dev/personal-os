import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { newId } from "@/lib/day";
import { saveExercise } from "../data/training-actions";
import {
	allExercises,
	parseSavedExercise,
	type CatalogExercise,
	type Pattern,
} from "../lib/exercise-guide";

export function QuickCreate({
	query,
	pattern,
	onCreated,
}: {
	query: string;
	pattern: Pattern | null;
	onCreated: (item: CatalogExercise) => void;
}) {
	const [expanded, setExpanded] = useState("");
	const [mode, setMode] = useState("Reps");
	const [category, setCategory] = useState("");
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const name = query.trim().slice(0, 60);
	if (
		name.length < 2 ||
		allExercises().some(
			(item) =>
				item.name.toLowerCase() === name.toLowerCase() ||
				item.category?.toLowerCase() === name.toLowerCase(),
		)
	)
		return null;
	if (
		expanded !== name &&
		allExercises().some((item) => item.name.toLowerCase().includes(name.toLowerCase()))
	)
		return (
			<PillButton
				variant="ghost"
				label={"Create “" + name + "”"}
				onPress={() => setExpanded(name)}
			/>
		);
	async function save() {
		const item = parseSavedExercise({
			id: "u-" + newId(),
			name,
			category,
			pattern: pattern ?? "conditioning",
			weighted: mode === "Weight",
			unit: mode === "Seconds" ? "s" : mode === "Minutes" ? "min" : "reps",
		});
		if (!item || busy) return;
		setBusy(true);
		setFailed(false);
		try {
			await saveExercise(item);
			onCreated(item);
			setCategory("");
		} catch (error) {
			console.error("[training] quick create failed", error);
			setFailed(true);
		} finally {
			setBusy(false);
		}
	}
	return (
		<View style={styles.body}>
			<View style={styles.row}>
				{["Reps", "Weight", "Seconds", "Minutes"].map((label) => (
					<FilterChip
						key={label}
						label={label}
						selected={mode === label}
						onPress={() => setMode(label)}
					/>
				))}
			</View>
			<TextField
				label="Category (optional)"
				value={category}
				onChangeText={setCategory}
				placeholder="Footwork, Pull day…"
			/>
			<PillButton label={"Create and add · " + name} disabled={busy} onPress={() => void save()} />
			{failed ? (
				<PoText variant="meta13" tone="textDanger">
					Couldn’t save. Try again.
				</PoText>
			) : null}
		</View>
	);
}
const styles = StyleSheet.create({
	body: { gap: 8 },
	row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
