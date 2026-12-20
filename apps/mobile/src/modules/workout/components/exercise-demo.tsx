import { useState } from "react";
import type { ExerciseMedia } from "../lib/exercise-guide";
import { Image as RemoteImage } from "expo-image";
import { StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { usePoTheme } from "@/theme";
import { useCatalog, useGuide } from "../hooks/use-catalog";
import { TrainingImage } from "./training-image";

/**
 * An exercise as the person added it: an animation plays on its own (cached for the gym), a photo
 * is shown still; without either, a plain tile. Reduced motion shows stills.
 */
export function ExerciseDemo({
	name,
	photo,
	media,
	height,
	radius = 28,
}: {
	name: string;
	photo: string;
	media?: ExerciseMedia;
	height: number;
	radius?: number;
}) {
	const { colors } = usePoTheme();
	const reduceMotion = useReducedMotion();
	const guide = useGuide(name);
	const pattern = useCatalog((state) => state.byName.get(name)?.pattern);
	const [failed, setFailed] = useState("");
	const source = media ?? guide?.media;
	const remote = source?.animation ?? source?.image;
	const box = [styles.box, { height, borderRadius: radius, backgroundColor: colors.bgSubtle }];
	const label = `${name} demonstration`;

	if (remote && failed !== remote) {
		return (
			<View style={box} accessible accessibilityRole="image" accessibilityLabel={label}>
				<RemoteImage
					onError={() => setFailed(remote)}
					source={{ uri: remote }}
					contentFit="cover"
					autoplay={!reduceMotion}
					cachePolicy="disk"
					transition={150}
					style={StyleSheet.absoluteFill}
				/>
			</View>
		);
	}
	return (
		<TrainingImage
			photo={name === "Easy freestyle" ? "swimming" : (pattern ?? photo)}
			drawing={source?.drawing}
			size={height}
			fill
			radius={radius}
		/>
	);
}

/** A small still of the exercise for lists: the person's photo or animation, or a plain tile. */
export function ExerciseThumb({
	name,
	photo,
	size,
	radius = 12,
}: {
	name: string;
	photo: string;
	size: number;
	radius?: number;
}) {
	const { colors } = usePoTheme();
	const guide = useGuide(name);
	const pattern = useCatalog((state) => state.byName.get(name)?.pattern);
	const [failed, setFailed] = useState("");
	const style = {
		width: size,
		height: size,
		borderRadius: radius,
		backgroundColor: colors.bgSubtle,
	};
	const remote = guide?.media?.image ?? guide?.media?.animation;
	if (remote && failed !== remote) {
		return (
			<RemoteImage
				onError={() => setFailed(remote)}
				source={{ uri: remote }}
				contentFit="cover"
				autoplay={false}
				cachePolicy="disk"
				style={style}
				accessibilityIgnoresInvertColors
			/>
		);
	}
	return (
		<TrainingImage
			photo={name === "Easy freestyle" ? "swimming" : (pattern ?? photo)}
			drawing={guide?.media?.drawing}
			size={size}
			radius={radius}
		/>
	);
}

const styles = StyleSheet.create({
	box: { width: "100%", overflow: "hidden" },
});
