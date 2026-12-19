/// <reference types="bun" />
import { expect, test } from "bun:test";
import { elapsedMs, transition, fixedTime } from "./activity";
import { rightNow, withDone, type Sources } from "./daily-math";
import { defaultSettings, emptyLog, parseLog, parsePlan, type Block } from "./daily-model";
import { carryBlocks, daySummary, typicalMinutes } from "./reflection";
import { collisions, propose, reconcilePlan, refreshDraft } from "./replan";
import { splitAtNow, todayTimeline } from "./timeline";

const today = "2026-12-19";
const settings = defaultSettings();
const sources: Sources = {
	modules: ["daily-life"],
	career: null,
	food: null,
	care: null,
	workout: null,
	faith: null,
};
const block = (id: string, minutes: number, length = 30, extra: Partial<Block> = {}): Block => ({
	id,
	title: id,
	minutes,
	length,
	module: "daily-life",
	detail: "",
	...extra,
});
const plan = (blocks: Block[], now: number, only?: string) =>
	propose(blocks, withDone(blocks, sources), [], settings, now, "Catch up", only);

test("a late morning works around a 90 minute event, interview and prayer", () => {
	const event = {
		id: "dentist",
		title: "Dentist",
		date: today,
		start: 570,
		end: 660,
		endDate: null,
		note: "",
		createdAt: "",
		tone: "statusViolet" as const,
	};
	const booked = todayTimeline(
		[],
		[
			{
				id: event.id,
				title: event.title,
				date: today,
				minutes: 570,
				detail: "",
				source: "personal",
				tone: event.tone,
				link: { kind: "event", id: event.id },
			},
		],
		today,
		[event],
	);
	expect(splitAtNow(booked, 650).ahead[0]?.length).toBe(90);
	const blocks = [
		block("read", 480),
		block("career-interview-a", 660, 45, { module: "career" }),
		block("faith-dhuhr", 720, 10, { module: "faith" }),
	];
	const result = propose(blocks, withDone(blocks, sources), booked, settings, 570, "Catch up");
	expect(result.blocks.find((item) => item.id === "read")?.minutes).toBe(730);
	expect(collisions(result.blocks, booked)).toEqual([]);
	expect(blocks[0]?.minutes).toBe(480);
});
test("Later only changes the requested row, respecting locks", () => {
	const rows = [block("a", 600), block("b", 630, 45, { fixed: true }), block("c", 675)];
	expect(plan(rows, 610, "a").blocks).toEqual([rows[1], rows[2], block("a", 705)]);
	expect(plan(rows, 610, "b").changes).toEqual([]);
});
test("a deadline allows shortening only to an approved minimum", () => {
	const task = block("study", 500, 60, { minimumLength: 15, deadline: 600 });
	expect(plan([task], 580).blocks[0]).toMatchObject({ minutes: 580, length: 20 });
	expect(plan([task], 590).unresolved).toHaveLength(1);
	expect(plan([block("a", 500, 60, { deadline: 600 })], 580).changes).toHaveLength(0);
});
test("failed placements roll back moves into occupied slots", () => {
	const tasks = [block("a", 500, 30, { priority: "Essential" }), block("b", 1290)];
	const result = plan(tasks, 1290);
	expect(result.blocks).toEqual(tasks);
	expect(result.changes).toHaveLength(0);
	expect(result.unresolved).toHaveLength(2);
});
test("low energy uses minimums, busy retains full essential durations", () => {
	const rows = [
		block("b", 480, 45, { minimumLength: 10 }),
		block("a", 510, 60, { priority: "Essential", minimumLength: 20 }),
	];
	const run = (mode: "Busy" | "Low energy") =>
		propose(rows, withDone(rows, sources), [], settings, 570, mode).blocks;
	expect(run("Busy").map((b) => [b.id, b.minutes, b.length])).toEqual([
		["a", 570, 60],
		["b", 630, 10],
	]);
	expect(run("Low energy").map((b) => b.length)).toEqual([20, 10]);
});
test("starting another activity pauses the first, restart and reopen preserve time", () => {
	const first = transition([], "a", "running", 100);
	const both = transition(first, "b", "running", 60100);
	const stored =
		parseLog(JSON.parse(JSON.stringify({ ...emptyLog(today), activities: both })))?.activities ??
		[];
	expect(stored[0]).toMatchObject({ state: "paused", elapsed: 60000 });
	const resumed = transition(stored, "a", "running", 120100);
	const finished = transition(resumed, "a", "completed", 180100);
	const reopened = transition(finished, "a", "reset", 240100);
	expect(reopened.find((a) => a.id === "a")).toMatchObject({ state: "paused", elapsed: 120000 });
	expect(reopened.find((a) => a.id === "b")?.elapsed).toBe(60000);
	expect(elapsedMs(first[0]!, 50)).toBe(0);
});
test("old day logs and malformed progress load safely", () => {
	expect(parseLog({ id: today, later: ["a"] })).toMatchObject({
		activities: [],
		carry: [],
		later: ["a"],
	});
	expect(
		parseLog({ id: today, activities: [null, { id: "a", changedAt: 2, state: 4 }] })?.activities,
	).toEqual([]);
	const task = block("a", 600, 30, {
		fixed: true,
		priority: "Optional",
		deadline: 720,
		minimumLength: 10,
	});
	expect(parsePlan({ id: today, blocks: [task] })?.blocks).toEqual([task]);
});
test("Now includes personal work, stays running and skips deferred and skipped rows", () => {
	const rows = [
		block("read", 500),
		block("skip", 600),
		block("hidden", 620),
		block("next", 650),
		block("daily-sleep", 1380),
	];
	const activities = transition(transition([], "read", "running", 1), "skip", "skipped", 2, "sick");
	const agenda = withDone(rows, sources, activities);
	expect(rightNow(agenda, 610, ["hidden"])).toMatchObject({
		item: { id: "read" },
		next: { id: "next" },
	});
	expect(splitAtNow(todayTimeline(agenda, [], today), 610).ahead[0]?.id).toBe("read");
	expect(propose(rows, agenda, [], settings, 610, "Catch up").changes).toEqual([]);
});
test("refresh preserves custom blocks, filters copies and applies live time changes", () => {
	const custom = block("custom", 540, 30, { module: "faith" });
	expect(fixedTime(custom)).toBe(false);
	const prayer = block("faith-asr", 960, 10, { module: "faith" });
	const live = [{ ...prayer, minutes: 970 }];
	expect(
		refreshDraft(
			withDone([custom, prayer], sources),
			[block("copy", 480, 10, { module: "faith" }), block("new", 600)],
			live,
		),
	).toEqual([custom, block("new", 600), ...live]);
	const past = block("career-interview-a", 600);
	expect(reconcilePlan([past, block("career-interview-b", 900)], [], 720)).toEqual([past]);
});
test("day review counts tracked work, carries only chosen unfinished personal rows", () => {
	const tasks = [
		block("a", 500, 30, { deadline: 600, fixed: true }),
		block("b", 600),
		block("c", 700, 30, { module: "food" }),
		block("daily-sleep", 1380),
	];
	const partial = transition(transition([], "a", "running", 1), "a", "partial", 600001, "train");
	const agenda = withDone(tasks, sources, transition(partial, "b", "completed", 610001));
	expect(daySummary(agenda, 700000)).toMatchObject({
		total: 3,
		tracked: 10,
		planned: 30,
		finished: 1,
		partial: 1,
	});
	expect(
		carryBlocks(
			agenda,
			tasks.map((t) => t.id),
		),
	).toEqual([block("a", 500)]);
});
test("duration hints require three completed measurements and ignore outliers and today", () => {
	const logs = [20, 22, 150, 1].map((minutes, i) => {
		const log = emptyLog("2026-12-" + (16 + i));
		log.activities = transition(
			transition([], "a", "running", 1),
			"a",
			"completed",
			minutes * 60000 + 1,
		);
		return log;
	});
	expect(typicalMinutes(logs.slice(0, 2), "a", today)).toBeNull();
	expect(typicalMinutes(logs, "a", today)).toEqual({ minutes: 22, count: 3 });
});
