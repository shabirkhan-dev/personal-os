import { type ImageStyle, type StyleProp, StyleSheet, View } from "react-native";
import { MovementArt } from "./movement-art";
import { usePoTheme } from "@/theme";

export function TrainingImage({
	photo,
	drawing,
	size,
	radius = 14,
	fill = false,
	style,
}: {
	drawing?: number[][];
	photo?: string | null;
	size: number;
	radius?: number;
	fill?: boolean;
	style?: StyleProp<ImageStyle>;
}) {
	const { colors } = usePoTheme();
	const box = [
		fill ? { width: "100%" as const, height: size } : { width: size, height: size },
		{ borderRadius: radius, backgroundColor: colors.accentSubtle },
		style,
	];
	return (
		<View style={[styles.empty, box]}>
			<MovementArt kind={photo ?? "gym"} drawing={drawing} />
		</View>
	);
}

const styles = StyleSheet.create({ empty: { alignItems: "center", justifyContent: "center" } });
