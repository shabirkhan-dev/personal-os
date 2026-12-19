import { View, StyleSheet } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import type { Block } from "../lib/daily-model";
import { createsCycle } from "../lib/constraints";
import { clockOf } from "@/modules/home/lib/module-day";

export type Constraints = { preparation: string; recovery: string; after: string };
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
