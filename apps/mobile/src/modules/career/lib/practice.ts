import type { Application, SkillSession, SkillPlan } from "./career-model";

function keywords(text: string) {
	return new Set(
		text
			.toLowerCase()
			.match(/[\p{L}\p{N}+#]{2,}/gu)
			?.filter(
				(word) =>
					![
						"the",
						"and",
						"for",
						"with",
						"to",
						"in",
						"of",
						"an",
						"on",
						"at",
						"is",
						"as",
						"or",
						"my",
						"your",
						"our",
						"from",
					].includes(word),
			),
	);
}

export function practiceGap(
	app: Pick<Application, "role" | "notes" | "stage">,
	plan: SkillPlan | null,
	sessions: SkillSession[],
) {
	if (!plan || app.stage === "closed" || app.stage === "offer") return null;
	const words = keywords(app.role + " " + app.notes);
	return (
		plan.weeks
			.flatMap((week, w) =>
				week.days.flatMap((day, d) => {
					const session = sessions.find((item) => item.week === w && item.day === d);
					if (session?.status === "done") return [];
					const matches = [...keywords(day.title + " " + day.detail)].filter((word) =>
						words.has(word),
					);
					return matches.length
						? [{ ...day, week: w + 1, day: d + 1, matches, partial: session?.status === "partial" }]
						: [];
				}),
			)
			.sort(
				(a, b) => b.matches.length - a.matches.length || Number(b.partial) - Number(a.partial),
			)[0] ?? null
	);
}

export function afterInterview(
	app: Pick<Application, "stage" | "interview" | "events">,
	now: Date,
) {
	if (app.stage !== "interview" || !app.interview) return false;
	const end = Date.parse(app.interview.at) + app.interview.minutes * 60000;
	return (
		now.getTime() >= end &&
		!app.events.some((event) => event.kind === "nudged" && Date.parse(event.at) >= end)
	);
}
