/// <reference types="bun" />
import { expect, test } from "bun:test";
import { RecordStore } from "@/lib/db/record-store";
import { memoryDriver } from "@/lib/db/testing/bun-driver";
import { doseDay, handleOnce, reconcile, scheduleVersion, staleDose } from "./reconciliation";
import { followUpPlans, type Planned } from "./reminder-plan";
import { defaultReminderSettings } from "./reminder-settings";

const plan: Planned = {
	id: "a",
	title: "A",
	body: "",
	when: { daily: { hour: 8, minute: 15 } },
	critical: false,
};
const pending = {
	identifier: "care.a",
	content: { data: { kind: "care", version: scheduleVersion(plan, true, 10) } },
};
test("reconcile missed, rescheduled and disabled alarms without touching other groups", () => {
	expect(reconcile("care", [plan], [pending], true, 10)).toEqual({ remove: [], write: [] });
	expect(reconcile("care", [plan], [], true, 10).write).toEqual([plan]);
	expect(
		reconcile("care", [{ ...plan, when: { daily: { hour: 9, minute: 0 } } }], [pending], true, 10)
			.write,
	).toHaveLength(1);
	expect(
		reconcile(
			"care",
			[],
			[pending, { identifier: "water.a", content: { data: { kind: "water" } } }],
			true,
			10,
		).remove,
	).toEqual(["care.a"]);
	expect(reconcile("care", [plan], [pending], true, 10, true).write).toHaveLength(1);
});
test("after midnight the previous day's late dose keeps its unexpired follow-up", () => {
	const settings = { ...defaultReminderSettings(), followUps: true, followUpMinutes: 30 };
	const now = new Date(2026, 4, 12, 0, 5);
	const plans = followUpPlans({
		now,
		days: 1,
		doses: [{ medicineId: "m", minutes: 1430, name: "M" }],
		marked: [],
		settings,
	});
	expect(plans[0]?.data?.day).toBe("2026-05-11");
	expect(doseDay(undefined, new Date(2026, 4, 11, 23, 50).getTime())).toBe("2026-05-11");
});
test("a completed or removed dose invalidates its snooze, another day stays scheduled", () => {
	const active = [{ id: "m", times: [480], active: true }];
	const data = { medicineId: "m", minutes: 480, day: "2026-05-11" };
	expect(staleDose(data, active, [data])).toBe(true);
	expect(staleDose(data, [], [])).toBe(true);
	expect(staleDose(data, active, [{ ...data, day: "2026-05-10" }])).toBe(false);
});
test("concurrent responses and SQLite reopen do not repeat an acknowledged action, failed actions retry", async () => {
	const driver = memoryDriver();
	const store = await RecordStore.open(driver);
	let count = 0;
	const act = async () => {
		count += 1;
	};
	await Promise.all([handleOnce(store, "glass", act), handleOnce(store, "glass", act)]);
	await handleOnce(await RecordStore.open(driver), "glass", act);
	expect(count).toBe(1);
	await expect(
		handleOnce(store, "next", async () => {
			throw new Error("offline");
		}),
	).rejects.toThrow("offline");
	await handleOnce(store, "next", act);
	expect(count).toBe(2);
});
