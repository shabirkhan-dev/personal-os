import type { CalendarEvent, CalendarItem } from "./model";

export const REPEATS = ["Daily", "Weekdays", "Weekly", "Monthly"] as const;
export type Repeat = (typeof REPEATS)[number];
const dayMs = 86400000;
const stamp = (day: string) => Date.parse(day + "T00:00:00Z");
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export function validDay(value: unknown): value is string {
	return (
		typeof value === "string" &&
		/^\d{4}-\d{2}-\d{2}$/.test(value) &&
		Number.isFinite(stamp(value)) &&
		key(stamp(value)) === value
	);
}
const cache = new Map<string, Intl.DateTimeFormat>();
function formatter(zone: string) {
	const cached = cache.get(zone);
	if (cached) return cached;
	const fmt = new Intl.DateTimeFormat("en-GB", {
		timeZone: zone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23",
	});
	if (cache.size >= 32) cache.clear();
	cache.set(zone, fmt);
	return fmt;
}
export function validZone(zone: unknown): zone is string {
	if (typeof zone !== "string" || !zone || zone.length > 100) return false;
	try {
		formatter(zone);
		return true;
	} catch {
		return false;
	}
}
function wall(ms: number, zone: string) {
	const parts = formatter(zone).formatToParts(ms);
	const get = (name: string) => Number(parts.find((part) => part.type === name)?.value);
	return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
}
/** Choose the first occurrence at fall-back, advance through a spring-forward gap. */
export function localStart(day: string, start: number, zone: string, viewer: string) {
	const target = stamp(day) + start * 60000;
	const candidates = [target - dayMs, target + dayMs]
		.map((t) => target - (wall(t, zone) - t))
		.sort((a, b) => a - b);
	const ms = candidates.find((t) => wall(t, zone) === target) ?? candidates[1]!;
	const local = wall(ms, viewer);
	return { date: key(local), minutes: (local - stamp(key(local))) / 60000 };
}
function matches(event: CalendarEvent, date: string) {
	if (date < event.date || (event.until && date > event.until) || event.exceptions?.includes(date))
		return false;
	switch (event.repeat) {
		case "Daily":
			return true;
		case "Weekdays":
			return ![0, 6].includes(new Date(stamp(date)).getUTCDay());
		case "Weekly":
			return (stamp(date) - stamp(event.date)) % (7 * dayMs) === 0;
		case "Monthly":
			return date.slice(-2) === event.date.slice(-2);
		default:
			return date === event.date;
	}
}
/** Expand only the visible interval plus the largest possible zone difference. */
export function occurrences(
	event: CalendarEvent,
	from: string,
	to: string,
	viewer: string,
): CalendarItem[] {
	const rows: CalendarItem[] = [];
	if (!validDay(from) || !validDay(to) || from > to) return rows;
	const first = event.repeat
		? Math.max(stamp(event.date), stamp(from) - 2 * dayMs)
		: stamp(event.date);
	const last = event.repeat ? stamp(to) + 2 * dayMs : first;
	for (let instant = first; instant <= last; instant += dayMs) {
		const origin = key(instant);
		if (!matches(event, origin)) continue;
		const local =
			event.zone && event.start !== null
				? localStart(origin, event.start, event.zone, viewer)
				: { date: origin, minutes: event.start };
		if (local.date > to || (event.endDate ?? local.date) < from) continue;
		const detail = [event.repeat, event.travel ? `${event.travel} min travel` : "", event.note]
			.filter(Boolean)
			.join(" · ");
		const row: CalendarItem = {
			id: "event-" + event.id + (event.repeat ? "-" + origin : ""),
			source: "personal",
			title: event.title,
			date: local.date,
			detail,
			tone: event.tone,
			link: { kind: "event", id: event.id },
			origin,
		};
		if (event.endDate) row.endDate = event.endDate;
		if (local.minutes !== null) row.minutes = local.minutes;
		if (event.start !== null && event.end !== null) row.duration = event.end - event.start;
		if (event.travel) row.travel = event.travel;
		rows.push(row);
	}
	return rows;
}
export function conflicts(rows: readonly CalendarItem[]) {
	const timed = rows
		.filter((row) => row.minutes !== undefined && !row.done)
		.sort((a, b) => a.minutes! - (a.travel ?? 0) - (b.minutes! - (b.travel ?? 0)));
	const warnings: string[] = [];
	let occupied: CalendarItem | undefined;
	let end = -Infinity;
	for (const row of timed) {
		if (occupied && row.minutes! - (row.travel ?? 0) < end)
			warnings.push(
				`${row.title} overlaps ${occupied.title}${row.travel ? " including travel" : ""}.`,
			);
		if (row.minutes! + (row.duration ?? 15) > end) {
			end = row.minutes! + (row.duration ?? 15);
			occupied = row;
		}
	}
	return warnings;
}
