import { View, StyleSheet } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { DEMANDS, type Block } from "../lib/daily-model";
import { createsCycle } from "../lib/constraints";
import { clockOf } from "@/modules/home/lib/module-day";

export type Constraints = {
	place: string;
	demand: (typeof DEMANDS)[number] | null;
	preparation: string;
	recovery: string;
	after: string;
};
export function ConstraintFields({
	draft,
	blocks,
	change,
}: {
	draft: Constraints & { id: string | null };
	blocks: readonly Block[];
	change: (values: Partial<Constraints>) => void;
}) {
	return (
		<>
			<TextField
				label="Required location (optional)"
				placeholder="Home"
				value={draft.place}
				onChangeText={(place) => change({ place })}
			/>
			<PoText variant="row15">Energy needed</PoText>
			<View style={styles.row}>
				<FilterChip label="Any" selected={!draft.demand} onPress={() => change({ demand: null })} />
				{DEMANDS.map((demand) => (
					<FilterChip
						key={demand}
						label={demand}
						selected={draft.demand === demand}
						onPress={() => change({ demand })}
					/>
				))}
			</View>
			<TextField
				label="Travel or preparation before"
				suffix="min"
				placeholder="0"
				keyboardType="number-pad"
				value={draft.preparation}
				onChangeText={(preparation) => change({ preparation })}
			/>
			<TextField
				label="Recovery after"
				suffix="min"
				placeholder="0"
				keyboardType="number-pad"
				value={draft.recovery}
				onChangeText={(recovery) => change({ recovery })}
			/>
			<PoText variant="row15">Schedule after</PoText>
			<View style={styles.row}>
				<FilterChip
					label="No prerequisite"
					selected={!draft.after}
					onPress={() => change({ after: "" })}
				/>
				{blocks
					.filter(
						(item) => item.id !== "daily-sleep" && !createsCycle(blocks, draft.id ?? "", item.id),
					)
					.map((item) => (
						<FilterChip
							key={item.id}
							label={`${clockOf(item.minutes)} · ${item.title}`}
							selected={draft.after === item.id}
							onPress={() => change({ after: item.id })}
						/>
					))}
			</View>
			<PoText variant="meta13">
				The planner reserves both buffers. Task order applies to today only.
			</PoText>
		</>
	);
}
const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: 8 } });
