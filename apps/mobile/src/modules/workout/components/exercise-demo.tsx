import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { PoText } from "@/components/ui/po-text";
import { useCatalog } from "../hooks/use-catalog";
import { useExercisePhoto } from "../hooks/use-exercise-photos";
import type { ExerciseMedia } from "../lib/exercise-guide";

import { STARTERS } from "../lib/starters";

const originals = new Map<string, { source: number; credit: string }>([
	[
		"starter-goblet",
		{ source: require("../../../../assets/training/goblet-squat.jpg"), credit: "philip" },
	],
	[
		"starter-lunge",
		{ source: require("../../../../assets/training/reverse-lunge.jpg"), credit: "philip" },
	],
	[
		"starter-press",
		{ source: require("../../../../assets/training/floor-press.jpg"), credit: "wger contributor" },
	],
]);

type Props = {
	name: string;
	photo?: string;
	media?: ExerciseMedia;
	height: number;
	radius?: number;
	thumb?: boolean;
};
export function ExerciseDemo({ name, media, height, radius = 20, thumb = false }: Props) {
	const exercise = useCatalog((state) => state.byName.get(name));
	const { uri } = useExercisePhoto(exercise?.id);
	const reduceMotion = useReducedMotion();
	const [failed, setFailed] = useState<string[]>([]);
	const links = media ?? exercise?.media;
	const candidates =
		thumb || reduceMotion ? [links?.image, links?.animation] : [links?.animation, links?.image];
	const url = [...(media ? [] : [uri]), ...candidates].find(
		(value) => value && !failed.includes(value),
	);
	// A starter can be renamed in the editor. Never show the old movement for a new name.
	const original =
		exercise && !media && STARTERS.some((item) => item.id === exercise.id && item.name === name)
			? originals.get(exercise.id)
			: undefined;
	const source = url ? { uri: url } : original?.source;
	if (!source) return null;
	return (
		<View style={thumb ? undefined : styles.full}>
			<Image
				accessibilityLabel={name + " demonstration"}
				source={source}
				contentFit="contain"
				autoplay={!thumb && !reduceMotion}
				cachePolicy="disk"
				onError={() => {
					if (url) setFailed((ids) => [...ids, url]);
				}}
				style={{ width: thumb ? height : "100%", height, borderRadius: radius }}
			/>
			{!thumb && !url && original ? (
				<PoText variant="meta13" tone="textSecondary">
					{original.credit + " · wger · CC BY-SA 4.0"}
				</PoText>
			) : null}
		</View>
	);
}
export function ExerciseThumb({
	name,
	size,
	radius = 12,
}: {
	name: string;
	photo?: string;
	size: number;
	radius?: number;
}) {
	return <ExerciseDemo name={name} height={size} radius={radius} thumb />;
}
const styles = StyleSheet.create({ full: { width: "100%", gap: 4 } });
