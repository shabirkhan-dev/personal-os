import type { AgendaItem } from "@/modules/daily/lib/daily-math";
import type { ModuleId } from "@/modules/onboarding/lib/options";
import { privateArea } from "@/lib/security/private-area";
import { clockOf } from "./module-day";
import type { MomentStep } from "./day-moment";

export type Choice = MomentStep & { reason: string; blockId?: string };
export function visibleModule(module: ModuleId, enabled: readonly ModuleId[], locked: boolean) {
	return enabled.includes(module) && !(locked && privateArea("/", module));
}

export function livePriorities(input: {
	enabled: readonly ModuleId[];
	locked: boolean;
	hideMoney: boolean;
	now: number;
	steps: readonly MomentStep[];
	status: Partial<Record<ModuleId, string>>;
	agenda: readonly AgendaItem[];
	later: readonly string[];
	briefed: boolean;
	closed: boolean;
}): Choice[] {
	const { enabled, locked, hideMoney, now, steps, status, agenda, later } = input;
	const visible = (module: ModuleId) => visibleModule(module, enabled, locked);
	const result: Choice[] = [];
	const seen = new Set<ModuleId>();
	const add = (choice: Choice) => {
		if (!visible(choice.module) || seen.has(choice.module) || result.length >= 3) return;
		seen.add(choice.module);
		result.push(choice);
	};
	const routine: Choice[] = [];
	for (const step of steps) {
		if (
			!visible(step.module) ||
			(input.briefed && step.id === "brief") ||
			(input.closed && step.id === "close")
		)
			continue;
		const urgent = step.id === "health-now" || step.id === "follow-ups";
		if (
			!urgent &&
			step.module !== "daily-life" &&
			(!status[step.module] ||
				status[step.module] === "Loading…" ||
				step.module === "health" ||
				step.module === "finance")
		)
			continue;
		const reason =
			step.module === "daily-life"
				? "Part of your daily routine"
				: step.module === "finance" && hideMoney
					? "Amounts hidden"
					: status[step.module] || "Suggested for this time of day";
		if (urgent) add({ ...step, reason });
		else routine.push({ ...step, reason });
	}
	const planned = agenda.filter(
		(item) =>
			item.id !== "daily-sleep" &&
			visible(item.module) &&
			!(item.module === "finance" && hideMoney),
	);
	const timed: { choice: Choice; rank: number; time: number }[] = [];
	for (const item of planned) {
		if (item.done || item.activity?.state === "skipped" || later.includes(item.id)) continue;
		const running = item.activity?.state === "running";
		if (!running && item.after && !agenda.some((other) => other.id === item.after && other.done))
			continue;
		const current = item.minutes <= now && now < item.minutes + (item.length || 15);
		const due = item.deadline !== undefined && item.deadline - now <= item.length + 30;
		const resume = item.activity?.state === "paused" || item.activity?.state === "partial";
		const missed = !current && item.minutes < now;
		if (missed && !resume && !due && item.priority !== "Essential" && !running) continue;
		const rank = running ? 0 : current ? 1 : due ? 2 : resume ? 3 : missed ? 4 : 5;
		const reason = running
			? "Timer running"
			: current
				? "Scheduled now"
				: due
					? "Finish by " + clockOf(item.deadline!)
					: resume
						? "Partly done · resume"
						: missed
							? "Essential · missed start"
							: "Coming up";
		timed.push({
			rank,
			time: item.minutes,
			choice: {
				id: "block-" + item.id,
				blockId: item.id,
				module: item.module,
				title: item.title,
				icon: running ? "Check bold" : "Sun",
				href: null,
				reason: reason + " · " + clockOf(item.minutes),
			},
		});
	}
	timed.sort(
		(a, b) => a.rank - b.rank || a.time - b.time || a.choice.id.localeCompare(b.choice.id),
	);
	for (const entry of timed) add(entry.choice);
	for (const entry of routine) {
		if (entry.module !== "daily-life" && planned.some((row) => row.module === entry.module))
			continue;
		add(entry);
	}
	return result;
}
