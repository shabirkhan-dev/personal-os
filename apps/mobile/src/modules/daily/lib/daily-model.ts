import { parseActivity, type Activity } from "./activity";
import { asArray, asBoolean, asNumber, asString, isRecord, oneOf } from "@/lib/storage/parse";

/**
 * Daily life's documents: the minimum day it protects, each day's log (ticks, energy, the one
 * good thing, the close), sleep, and the day plan. Read back through `parse` so an older or
 * damaged row becomes a valid value.
 */

export const MINIMUM_IDS = [
	"pray",
	"train",
	"protein",
	"apply",
	"routines",
	"read",
	"phone",
] as const;
export type MinimumId = (typeof MINIMUM_IDS)[number];
/** An item the person wrote themselves ("Call mum", "10 push-ups"), ticked by hand. */
export type OwnId = `c-${string}`;
export type MinimumKey = MinimumId | OwnId;
export type OwnItem = { id: OwnId; label: string };

const OWN_ID = /^c-[a-z0-9]{3,24}$/;
export const isOwnId = (value: string): value is OwnId => OWN_ID.test(value);

export const PLAN_MODULES = [
	"faith",
	"career",
	"food",
	"workout",
	"skincare",
	"finance",
	"fashion",
	"daily-life",
] as const;
export type PlanModule = (typeof PLAN_MODULES)[number];

export const WIND_DOWN = ["phone", "skin", "dua", "lights", "bed"] as const;
export type WindDownId = (typeof WIND_DOWN)[number];

export type DailySettings = {
	id: "settings";
	setUp: boolean;
	minimum: MinimumKey[];
	/** The person's own minimum items, in the order they wrote them. */
	own: OwnItem[];
	/** Minutes after midnight. */
	bedAt: number;
	wakeAt: number;
	weekendWakeAt: number;
	windDownAt: number;
	/** Minutes of sleep to aim for. */
	sleepTarget: number;
	/** Pages for "Read N pages". */
	readPages: number;
	alarms: { fajr: boolean; windDown: boolean; weekend: boolean };
};

export type DayLog = {
	/** "YYYY-MM-DD". */
	id: string;
	/** Daily's own minimum items ticked by hand (read, phone). */
	ticked: MinimumKey[];
	windDown: WindDownId[];
	energy: number | null;
	good: string;
	/** Plan blocks pushed with Later. */
	later: string[];
	activities?: Activity[];
	excludedTimes?: string[];
	carry?: Block[];
	briefAt: string | null;
	closedAt: string | null;
	/** The minimum day as it stood when last seen, so past days keep their result. */
	kept: number;
	total: number;
};

/** A night's sleep; the id is the day it ended (the morning). */
export type SleepLog = { id: string; bedAt: string; wakeAt: string };

export const PRIORITIES = ["Essential", "Important", "Optional"] as const;
export const DEMANDS = ["Low", "Moderate", "High"] as const;
export type Block = {
	demand?: (typeof DEMANDS)[number];
	place?: string;
	after?: string;
	preparation?: number;
	recovery?: number;
	fixed?: boolean;
	priority?: (typeof PRIORITIES)[number];
	minimumLength?: number;
	deadline?: number;

	id: string;
	minutes: number;
	length: number;
	title: string;
	detail: string;
	module: PlanModule;
};

export const CADENCES = ["Every day", "Weekdays", "Weekends", "Weekly"] as const;
export type Routine = { block: Block; cadence: (typeof CADENCES)[number]; weekday: number };
export type PlanSnapshot = { blocks: Block[]; routines: Routine[] };
export type DayPlan = {
	id: string;
	blocks: Block[];
	createdAt: string;
	routines?: Routine[];
	previous?: PlanSnapshot;
};

// --- parsing ------------------------------------------------------------------------------------

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const asDay = (value: unknown) => (typeof value === "string" && DAY.test(value) ? value : null);
const asIso = (value: unknown) =>
	typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null;
const minute = (value: unknown, fallback: number) =>
	Math.min(1439, Math.max(0, Math.round(asNumber(value, fallback))));
/** Known minimum ids and the person's own ("c-…"), without repeats. */
function minimumKeys(value: unknown): MinimumKey[] {
	return [
		...new Set(
			asArray(value, (item) =>
				typeof item === "string" &&
				((MINIMUM_IDS as readonly string[]).includes(item) || isOwnId(item))
					? (item as MinimumKey)
					: null,
			),
		),
	];
}

const some = <T extends string>(value: unknown, options: readonly T[]): T[] => [
	...new Set(
		asArray(value, (item) =>
			typeof item === "string" && (options as readonly string[]).includes(item)
				? (item as T)
				: null,
		),
	),
];

export function defaultSettings(): DailySettings {
	return {
		id: "settings",
		setUp: false,
		/** Empty until the person picks their own. */
		minimum: [],
		own: [],
		bedAt: 23 * 60,
		wakeAt: 5 * 60 + 30,
		weekendWakeAt: 6 * 60 + 30,
		windDownAt: 22 * 60 + 30,
		sleepTarget: 7 * 60 + 30,
		readPages: 10,
		alarms: { fajr: true, windDown: true, weekend: false },
	};
}

export function parseSettings(raw: unknown): DailySettings | null {
	if (!isRecord(raw)) return null;
	const base = defaultSettings();
	const alarms = isRecord(raw.alarms) ? raw.alarms : {};
	const own = asArray(raw.own, (item) => {
		if (!isRecord(item)) return null;
		const id = asString(item.id, "");
		const label = asString(item.label, "").trim().slice(0, 60);
		return isOwnId(id) && label ? { id, label } : null;
	}).slice(0, 12);
	return {
		id: "settings",
		setUp: asBoolean(raw.setUp, false),
		minimum: Array.isArray(raw.minimum)
			? minimumKeys(raw.minimum).filter(
					(key) => !isOwnId(key) || own.some((item) => item.id === key),
				)
			: base.minimum,
		own,
		bedAt: minute(raw.bedAt, base.bedAt),
		wakeAt: minute(raw.wakeAt, base.wakeAt),
		weekendWakeAt: minute(raw.weekendWakeAt, base.weekendWakeAt),
		windDownAt: minute(raw.windDownAt, base.windDownAt),
		sleepTarget: Math.min(
			12 * 60,
			Math.max(4 * 60, Math.round(asNumber(raw.sleepTarget, base.sleepTarget))),
		),
		readPages: Math.min(200, Math.max(1, Math.round(asNumber(raw.readPages, base.readPages)))),
		alarms: {
			fajr: asBoolean(alarms.fajr, base.alarms.fajr),
			windDown: asBoolean(alarms.windDown, base.alarms.windDown),
			weekend: asBoolean(alarms.weekend, base.alarms.weekend),
		},
	};
}

export function emptyLog(day: string): DayLog {
	return {
		id: day,
		ticked: [],
		windDown: [],
		energy: null,
		good: "",
		later: [],
		activities: [],
		carry: [],
		briefAt: null,
		closedAt: null,
		kept: 0,
		total: 0,
	};
}

export function parseLog(raw: unknown): DayLog | null {
	if (!isRecord(raw)) return null;
	const id = asDay(raw.id);
	if (!id) return null;
	const energy = asNumber(raw.energy, 0);
	const total = Math.max(0, Math.min(7, Math.round(asNumber(raw.total, 0))));
	return {
		id,
		ticked: minimumKeys(raw.ticked),
		windDown: some(raw.windDown, WIND_DOWN),
		energy: energy >= 1 && energy <= 5 ? Math.round(energy) : null,
		good: asString(raw.good, "").slice(0, 200),
		carry: asArray(raw.carry, parseBlock).filter(
			(item) => item.module === "daily-life" && item.id !== "daily-sleep",
		),
		activities: asArray(raw.activities, parseActivity),
		excludedTimes: asArray(raw.excludedTimes, (v) => (typeof v === "string" ? v : null)),
		later: asArray(raw.later, (item) => (typeof item === "string" ? item : null)),
		briefAt: asIso(raw.briefAt),
		closedAt: asIso(raw.closedAt),
		kept: Math.max(0, Math.min(total, Math.round(asNumber(raw.kept, 0)))),
		total,
	};
}

export function parseSleep(raw: unknown): SleepLog | null {
	if (!isRecord(raw)) return null;
	const id = asDay(raw.id);
	const bedAt = asIso(raw.bedAt);
	const wakeAt = asIso(raw.wakeAt);
	if (!id || !bedAt || !wakeAt) return null;
	const minutes = (Date.parse(wakeAt) - Date.parse(bedAt)) / 60_000;
	return minutes > 30 && minutes < 18 * 60 ? { id, bedAt, wakeAt } : null;
}

function parseBlock(raw: unknown): Block | null {
	if (!isRecord(raw)) return null;
	const id = asString(raw.id, "");
	const title = asString(raw.title, "").trim();
	if (!id || !title) return null;
	return {
		id,
		minutes: minute(raw.minutes, 9 * 60),
		fixed: asBoolean(raw.fixed, false),
		...(asString(raw.place, "").trim()
			? { place: asString(raw.place, "").trim().slice(0, 60) }
			: {}),
		...(raw.demand ? { demand: oneOf(raw.demand, DEMANDS, "Moderate") } : {}),
		...(asString(raw.after, "") ? { after: asString(raw.after, "") } : {}),
		...(asNumber(raw.preparation, 0) > 0
			? { preparation: Math.min(180, Math.round(asNumber(raw.preparation, 0))) }
			: {}),
		...(asNumber(raw.recovery, 0) > 0
			? { recovery: Math.min(180, Math.round(asNumber(raw.recovery, 0))) }
			: {}),
		priority: oneOf(raw.priority, PRIORITIES, "Important"),
		...(typeof raw.minimumLength === "number"
			? { minimumLength: Math.max(1, Math.min(600, Math.round(raw.minimumLength))) }
			: {}),
		...(typeof raw.deadline === "number" ? { deadline: minute(raw.deadline, 1439) } : {}),
		length: Math.min(600, Math.max(0, Math.round(asNumber(raw.length, 30)))),
		title: title.slice(0, 80),
		detail: asString(raw.detail, "").slice(0, 80),
		module: oneOf(raw.module, PLAN_MODULES, "daily-life"),
	};
}

function parseRoutine(raw: unknown): Routine | null {
	if (!isRecord(raw)) return null;
	const block = parseBlock(raw.block);
	const cadence = CADENCES.find((c) => c === raw.cadence);
	const weekday = asNumber(raw.weekday, -1);
	if (
		!block ||
		block.module !== "daily-life" ||
		block.id === "daily-sleep" ||
		!cadence ||
		!Number.isInteger(weekday) ||
		weekday < 0 ||
		weekday > 6
	)
		return null;
	return { block, cadence, weekday };
}

export function parsePlan(raw: unknown): DayPlan | null {
	if (!isRecord(raw)) return null;
	const id = asDay(raw.id);
	if (!id) return null;
	return {
		id,
		...(Array.isArray(raw.routines) ? { routines: asArray(raw.routines, parseRoutine) } : {}),
		...(isRecord(raw.previous) &&
		Array.isArray(raw.previous.blocks) &&
		Array.isArray(raw.previous.routines)
			? {
					previous: {
						blocks: asArray(raw.previous.blocks, parseBlock),
						routines: asArray(raw.previous.routines, parseRoutine),
					},
				}
			: {}),
		blocks: asArray(raw.blocks, parseBlock).sort((a, b) => a.minutes - b.minutes),
		createdAt: asIso(raw.createdAt) ?? new Date(0).toISOString(),
	};
}
