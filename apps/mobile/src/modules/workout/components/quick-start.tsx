import { useEffect } from "react";
import { View, StyleSheet, Pressable, ScrollView } from "react-native";
import { PoText } from "@/components/ui/po-text";
import { PillButton } from "@/components/ui/pill-button";
import { usePoTheme } from "@/theme";
import { templateRoutes } from "@/modules/templates/navigation";
import { useLiveSession } from "../hooks/live-store";
import { startSession } from "../hooks/live-actions";
import { QUICK, templateById } from "../lib/library";
import { SPORT_LABELS } from "../lib/training-model";
import { trainingRoutes } from "../navigation";
import { TrainingImage } from "./training-image";
import { Card, CardHead } from "./home-cards";

export function QuickStart({ first }: { first: boolean }) {
	const live = useLiveSession((state) => state.data);
	const hydrate = useLiveSession((state) => state.hydrate);
	useEffect(() => {
		void hydrate();
	}, [hydrate]);
	const { colors } = usePoTheme();
	return (
		<Card>
			{live ? (
				<PillButton
					label={
						"Resume · " + (live.snapshot?.title ?? templateById(live.template)?.title ?? "Workout")
					}
					onPress={() => startSession(live.template)}
				/>
			) : null}
			<CardHead title="Quick start" right="Tap to train" />
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				contentContainerStyle={styles.row}
			>
				{QUICK.map((item) => (
					<Pressable
						key={item.id}
						accessibilityRole="button"
						accessibilityLabel={`Start ${item.title}, ${item.short}`}
						onPress={() => startSession(item.id)}
						style={[styles.tile, { backgroundColor: colors.bgSubtle }]}
					>
						<TrainingImage photo={item.sport} size={80} fill />
						<PoText variant="text14Medium">{SPORT_LABELS[item.sport]}</PoText>
						<PoText variant="meta13" tone="textSecondary">
							{item.short}
						</PoText>
					</Pressable>
				))}
			</ScrollView>
			<View style={styles.row}>
				<PillButton label="Pick exercises" style={styles.flex} onPress={trainingRoutes.exercises} />
				<PillButton
					style={styles.flex}
					label="Build routine"
					variant="secondary"
					onPress={() => trainingRoutes.builder()}
				/>
			</View>
			{first ? (
				<PillButton
					label="Import JSON or copy an AI prompt"
					variant="ghost"
					onPress={() => templateRoutes.browse("training")}
				/>
			) : null}
		</Card>
	);
}
const styles = StyleSheet.create({
	row: { flexDirection: "row", gap: 8 },
	tile: { width: 124, gap: 4, borderRadius: 16, padding: 8 },
	flex: { flex: 1 },
});
