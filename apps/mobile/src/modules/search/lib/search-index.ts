import { addDays, dayKey } from "@personal-os/domain/dates";
/**
 * One search across the app: every module turns its records into entries, and `searchEntries`
 * ranks them against what the person typed. Pure, so it is tested without a phone.
 */

export type SearchEntry = {
	id: string;
	day?: string;
	/** "Food", "Money", "Health"… shown above the title. */
	module: string;
	title: string;
	subtitle: string;
	/** The screen it opens, as an Expo Router href. */
	href: string;
};

const normal = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").trim();

/** How well an entry matches every word typed; 0 when one of the words is missing. */
export function scoreEntry(entry: SearchEntry, words: readonly string[]): number {
	const title = normal(entry.title);
	const rest = normal(`${entry.subtitle} ${entry.module}`);
	let score = 0;
	for (const word of words) {
		if (title.startsWith(word)) score += 4;
		else if (title.split(/\s+/).some((part) => part.startsWith(word))) score += 3;
		else if (title.includes(word)) score += 2;
		else if (rest.includes(word)) score += 1;
		else return 0;
	}
	return score;
}

/** The best `limit` matches for `query`, best first; nothing for an empty query. */
export function searchEntries(
	entries: readonly SearchEntry[],
	query: string,
	limit = 40,
	period: Period = "Any time",
	now = new Date(),
): SearchEntry[] {
	const dates: string[] = [];
	const words = normal(query)
		.split(/\s+/)
		.filter((word) => {
			if (/^\d{4}-\d{2}-\d{2}$/.test(word)) {
				dates.push(word);
				return false;
			}
			return Boolean(word);
		});
	const days = period === "7 days" ? 7 : period === "30 days" ? 30 : period === "90 days" ? 90 : 0;
	const from = dayKey(addDays(now, 1 - days)),
		to = dayKey(now);
	const dated = dates.length > 0 || days > 0;
	if (!dated && words.length === 0) return [];
	return entries
		.filter(
			(entry) =>
				!dated ||
				(entry.day &&
					(!days || (entry.day >= from && entry.day <= to)) &&
					dates.every((day) => day === entry.day)),
		)
		.map((entry) => ({ entry, score: words.length ? scoreEntry(entry, words) : 1 }))
		.filter((item) => item.score > 0)
		.sort(
			(a, b) =>
				b.score - a.score ||
				(dated ? (b.entry.day ?? "").localeCompare(a.entry.day ?? "") : 0) ||
				a.entry.title.localeCompare(b.entry.title),
		)
		.slice(0, limit)
		.map((item) => item.entry);
}

/** Remember only submitted searches in the current screen session. */
export function rememberSearch(history: readonly string[], query: string) {
	const trimmed = query.trim();
	return trimmed
		? [trimmed, ...history.filter((item) => normal(item) !== normal(trimmed))].slice(0, 5)
		: [...history];
}

export const periods = ["Any time", "7 days", "30 days", "90 days"] as const;
export type Period = (typeof periods)[number];
