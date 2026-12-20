import { View, StyleSheet } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PoText } from "@/components/ui/po-text";
import { TextField } from "@/components/ui/text-field";
import { descriptions, MODES, windowed, type Adjustment, type ModeInput } from "../lib/modes";

export const emptyInput = { from: "", to: "", place: "" };
export function ModePicker({
	mode,
	input,
	change,
}: {
	mode: Adjustment;
	input: ModeInput;
	change: (mode: Adjustment, input: ModeInput) => void;
}) {
	return (
		<>
			<View style={styles.row}>
				{MODES.map((value) => (
					<FilterChip
						key={value}
						label={value}
						selected={mode === value}
						onPress={() =>
							change(value, value === mode ? input : { ...emptyInput, place: input.place })
						}
					/>
				))}
			</View>
			<PoText variant="meta13">{descriptions[mode]}</PoText>
			{windowed(mode) ? (
				<>
					<TextField
						label="Window starts"
						placeholder="09:00"
						value={input.from}
						onChangeText={(from) => change(mode, { ...input, from })}
					/>
					<TextField
						label="Window ends"
						placeholder="11:00"
						value={input.to}
						onChangeText={(to) => change(mode, { ...input, to })}
					/>
				</>
			) : null}
			<TextField
				label="Available location (optional)"
				placeholder="Home"
				value={input.place}
				onChangeText={(place) => change(mode, { ...input, place })}
			/>
		</>
	);
}
const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: 8 } });
