import { FilterChip } from "@/components/module-ui";
import { textStyles } from "@personal-os/tokens";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Icon } from "@/components/icons";
import { ModuleScreen } from "@/components/module-screen";
import { PoText } from "@/components/ui/po-text";
import { toTextStyle, usePoTheme } from "@/theme";
import { useSearchEntries } from "../hooks/use-search-entries";
import { periods, type Period, searchEntries, rememberSearch } from "../lib/search-index";

const inputStyle = toTextStyle(textStyles.body15);

/** One search across everything saved on the phone: recipes, money, medicines, jobs, screens… */
export function SearchScreen() {
	const { colors } = usePoTheme();
	const [query, setQuery] = useState("");
	const [period, setPeriod] = useState<Period>("Any time");
	const entries = useSearchEntries();
	const [filter, setFilter] = useState("All");
	const [history, setHistory] = useState<string[]>([]);
	const remember = () => setHistory((current) => rememberSearch(current, query));
	const modules = ["All", ...new Set(entries.map((entry) => entry.module))];
	const matches = searchEntries(
		filter === "All" ? entries : entries.filter((entry) => entry.module === filter),
		query,
		entries.length,
		period,
	);
	const results = matches.slice(0, 40);
	const typed = query.trim().length > 0 || period !== "Any time";

	return (
		<ModuleScreen label="Search" tab="today" onHome={() => router.dismissTo("/")}>
			<View style={[styles.search, { backgroundColor: colors.bgSubtle }]}>
				<Icon name="Search" size={16} color={colors.textSecondary} />
				<TextInput
					value={query}
					onChangeText={setQuery}
					placeholder="Search your recipes, money, medicines…"
					placeholderTextColor={colors.textTertiary}
					accessibilityLabel="Search everything"
					returnKeyType="search"
					onSubmitEditing={remember}
					style={[inputStyle, styles.flex, { color: colors.textPrimary }]}
				/>
				{typed ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Clear the search"
						hitSlop={10}
						onPress={() => {
							setQuery("");
							setPeriod("Any time");
						}}
					>
						<Icon name="Line/Close" size={16} color={colors.textSecondary} />
					</Pressable>
				) : null}
			</View>

			<View style={styles.chips}>
				{periods.map((name) => (
					<FilterChip
						key={name}
						label={name}
						selected={period === name}
						onPress={() => setPeriod(name)}
					/>
				))}
			</View>
			<View style={styles.chips}>
				{modules.map((name) => (
					<FilterChip
						key={name}
						label={name}
						selected={filter === name}
						onPress={() => setFilter(name)}
					/>
				))}
			</View>
			{!typed && history.length > 0 ? (
				<>
					<PoText variant="row15">Recent searches</PoText>
					<View style={styles.chips}>
						{history.map((item) => (
							<FilterChip key={item} label={item} selected={false} onPress={() => setQuery(item)} />
						))}
						<FilterChip label="Clear recent" selected={false} onPress={() => setHistory([])} />
					</View>
				</>
			) : null}
			{!typed ? (
				<PoText variant="body15" tone="textSecondary" style={styles.pad}>
					Type a date like 2026-05-14 or choose a period for dated records. Applications and
					wardrobe use the date added. It all stays on this phone.
				</PoText>
			) : results.length === 0 ? (
				<PoText variant="body15" tone="textSecondary" style={styles.pad}>
					{`Nothing matches "${query.trim()}".`}
				</PoText>
			) : (
				<View style={[styles.list, { backgroundColor: colors.bgSurface }]}>
					<PoText variant="meta13" tone="textSecondary">
						Showing {results.length} of {matches.length} matches
					</PoText>
					{results.map((item, index) => (
						<Pressable
							key={item.id}
							accessibilityRole="button"
							accessibilityLabel={`${item.title}, ${item.module}`}
							onPress={() => {
								remember();
								router.push(item.href as Parameters<typeof router.push>[0]);
							}}
							style={({ pressed }) => [
								styles.row,
								index > 0 ? { borderTopWidth: 1, borderTopColor: colors.borderDefault } : null,
								pressed ? { backgroundColor: colors.bgHover } : null,
							]}
						>
							<View style={styles.flex}>
								<PoText variant="eyebrow11" tone="textTertiary">
									{item.module.toUpperCase()}
									{item.day ? " · " + item.day : ""}
								</PoText>
								<PoText variant="row15" numberOfLines={1}>
									{item.title}
								</PoText>
								{item.subtitle ? (
									<PoText variant="meta13" tone="textSecondary" numberOfLines={1}>
										{item.subtitle}
									</PoText>
								) : null}
							</View>
							<Icon name="Line/Chevron right" size={16} color={colors.textTertiary} />
						</Pressable>
					))}
				</View>
			)}
		</ModuleScreen>
	);
}

const styles = StyleSheet.create({
	chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	flex: { flex: 1, minWidth: 0, gap: 2 },
	pad: { paddingHorizontal: 8 },
	search: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 48,
		paddingHorizontal: 16,
		borderRadius: 24,
	},
	list: { paddingHorizontal: 16, borderRadius: 22 },
	row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
});
