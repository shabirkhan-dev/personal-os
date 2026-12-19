import { useState } from "react";
import { PillButton } from "@/components/ui/pill-button";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { Icon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { PoText } from "@/components/ui/po-text";
import { SelectCard } from "@/components/ui/select-card";
import { SetupFrame } from "@/modules/onboarding/components/setup-frame";
import { onboardingRoutes } from "@/modules/onboarding/lib/flow";
import {
	goalModule,
	goalOptions,
	type ModuleOption,
	moduleOptions,
} from "@/modules/onboarding/lib/options";
import { modulesForGoals, useOnboardingStore } from "@/modules/onboarding/store/onboarding-store";
import { rise, usePoTheme } from "@/theme";
import { haptics } from "@/lib/haptics";

/** 12 Setup 5 · Modules: recommended from the ranked goals, plus optional extras. */
export default function ModulesScreen() {
	const { colors } = usePoTheme();
	const goals = useOnboardingStore((state) => state.goals);
	const modules = useOnboardingStore((state) => state.modules);
	const toggleModule = useOnboardingStore((state) => state.toggleModule);

	const set = useOnboardingStore((state) => state.set);
	const [showExtras, setShowExtras] = useState(false);
	const minimal = modules.length === 1 && modules[0] === "daily-life";
	const recommendedIds = modulesForGoals(goals);
	const recommended = recommendedIds
		.map((id) => moduleOptions.find((option) => option.id === id))
		.filter((option): option is ModuleOption => option !== undefined);
	const extras = moduleOptions.filter((option) => !recommendedIds.includes(option.id));

	const why = (option: ModuleOption): string => {
		if (option.id === "daily-life") return "Your routine";
		const rank = goals.findIndex((goal) => goalModule[goal] === option.id);
		const goal = goalOptions.find((item) => item.id === goals[rank]);
		return goal ? `Goal ${rank + 1} · ${goal.label.toLowerCase()}` : "Recommended";
	};

	return (
		<SetupFrame
			step={5}
			route={onboardingRoutes.modules}
			title="Your modules"
			body={[
				"Start with Daily Life or choose modules for your goals. You can change these later in Profile.",
			]}
			gap={18}
		>
			{!minimal || recommendedIds.length > 1 ? (
				<PillButton
					variant="secondary"
					label={minimal ? "Use goal recommendations" : "Start with Daily Life only"}
					onPress={() => {
						haptics.select();
						set("modules", minimal ? recommendedIds : ["daily-life"]);
					}}
				/>
			) : null}
			<View style={styles.labelRow}>
				<View style={styles.labelLeft}>
					<Icon name="Filled/Sparkle" size={14} color={colors.statusViolet} />
					<PoText variant="eyebrow11" tone="textSecondary">
						Recommended for you
					</PoText>
				</View>
				<PoText variant="eyebrow11" tone="textTertiary">
					{`${modules.length} on`}
				</PoText>
			</View>
			<View style={styles.gap10} />
			<View style={styles.list}>
				{recommended.map((option, index) => {
					const on = modules.includes(option.id);
					return (
						<Animated.View key={option.id} entering={rise(60 * index)}>
							<SelectCard
								selected={on}
								onPress={() => {
									haptics.select();
									toggleModule(option.id);
								}}
								radius={28}
								accessibilityLabel={option.label}
								style={styles.row}
							>
								<View style={[styles.tile44, { backgroundColor: colors[option.tileTone] }]}>
									<Icon name={option.icon} color={colors[option.iconTone]} />
								</View>
								<View style={styles.text}>
									<View style={styles.nameRow}>
										<PoText variant="row15">{option.label}</PoText>
										<View style={[styles.why, { backgroundColor: colors.bgSurface }]}>
											<PoText variant="eyebrow11" tone="textLink" numberOfLines={1}>
												{why(option)}
											</PoText>
										</View>
									</View>
									<PoText variant="meta13" tone="textSecondary">
										{option.summary}
									</PoText>
								</View>
								<Checkbox checked={on} size={24} />
							</SelectCard>
						</Animated.View>
					);
				})}
			</View>
			{extras.length > 0 ? (
				<>
					<View style={styles.gap16} />
					<View style={styles.labelRow}>
						<PoText variant="eyebrow11" tone="textSecondary">
							More modules
						</PoText>
						<PoText variant="eyebrow11" tone="textTertiary">
							Add anytime
						</PoText>
					</View>
					<View style={styles.gap10} />
					<PillButton
						variant="secondary"
						label={
							showExtras
								? "Hide optional modules"
								: `Explore ${extras.length} more · ${extras.filter((option) => modules.includes(option.id)).length} on`
						}
						onPress={() => setShowExtras(!showExtras)}
					/>
					{showExtras ? (
						<Animated.View layout={LinearTransition} style={styles.extras}>
							{extras.map((option) => {
								const on = modules.includes(option.id);
								return (
									<Pressable
										key={option.id}
										accessibilityRole="checkbox"
										accessibilityLabel={`${option.label}. ${option.summary}`}
										accessibilityState={{ checked: on }}
										onPress={() => toggleModule(option.id)}
										style={[
											styles.extra,
											on
												? {
														borderStyle: "solid",
													}
												: {},
										]}
									>
										<View style={[styles.tile40, { backgroundColor: colors[option.tileTone] }]}>
											<Icon name={option.icon} color={colors[option.iconTone]} />
										</View>
										<PoText
											variant="row15"
											tone={on ? "textPrimary" : "textSecondary"}
											style={styles.flex}
										>
											{option.label}
											{"\n"}
											<PoText variant="meta13" tone="textSecondary">
												{option.summary}
											</PoText>
										</PoText>
										{on ? (
											<Checkbox checked size={24} />
										) : (
											<View style={[styles.add, { backgroundColor: colors.bgSubtle }]}>
												<Icon name="Filled/Plus" size={16} color={colors.textPrimary} />
											</View>
										)}
									</Pressable>
								);
							})}
						</Animated.View>
					) : null}
				</>
			) : null}
		</SetupFrame>
	);
}

const styles = StyleSheet.create({
	gap10: { height: 10 },
	gap16: { height: 16 },
	flex: { flex: 1 },
	labelRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingHorizontal: 8,
	},
	labelLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
	list: { gap: 8 },
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingLeft: 12,
		paddingRight: 16,
		paddingVertical: 12,
	},
	tile44: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	tile40: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: "center",
		justifyContent: "center",
	},
	text: { flex: 1, gap: 4 },
	nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
	why: { flexShrink: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
	extras: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
	extra: {
		flexBasis: "47%",
		flexGrow: 1,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		padding: 8,
		borderRadius: 20,
		borderStyle: "dashed",
	},
	add: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
