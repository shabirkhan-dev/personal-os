/// <reference types="bun" />
import { test, expect } from "bun:test";
import { defaultSettings, newEntry, parseEntry } from "@personal-os/domain/finance";
import { parseDream } from "@personal-os/domain/wishlist";
import { buyingRoom, contributionFor } from "./funding";
const now = new Date(2026, 1, 10);
const base = defaultSettings(new Date(2026, 1, 1));
const settings = {
	...base,
	setUp: true,
	limits: { ...base.limits, other: 500 },
	balance: 900,
	saved: 200,
	monthlyIncome: 0,
	salary: 8000,
};
const dream = parseDream({ id: "d", name: "Bike", addedAt: now.toISOString(), price: 400 })!;
test("availability protects actual savings and unpaid bills without treating expected pay as income", () => {
	const bill = {
		id: "a",
		amount: 450,
		category: "bills" as const,
		dueDay: 15,
		paid: [],
		provider: "",
		name: "Rent",
		since: "2026-02",
	};
	expect(buyingRoom(settings, [], [bill], now)).toMatchObject({
		available: 250,
		monthly: 0,
		reserved: 450,
	});
	expect(buyingRoom(settings, [], [], now).available).toBe(500);
});
test("new savings cannot exceed remaining line room or remaining goal", () => {
	const prior = newEntry({ kind: "spend", amount: 300, title: "Food", category: "other" }, now);
	expect(() => contributionFor(dream, settings, [prior], 201, "other", now)).toThrow();
	expect(() => contributionFor(dream, settings, [], 401, "other", now)).toThrow();
	const { entry, updated } = contributionFor(dream, settings, [], 125.5, "other", now);
	expect(parseDream(updated)?.savedAmount).toBe(125.5);
	expect(updated.contributions[0]?.entryId).toBe(parseEntry(entry)?.id ?? null);
	expect(buyingRoom(settings, [entry], [], now).available).toBe(374.5);
});

test("a failed contribution transaction leaves no orphan entry in SQLite", async () => {
	const { RecordStore } = await import("@/lib/db/record-store");
	const { memoryDriver } = await import("@/lib/db/testing/bun-driver");
	const driver = memoryDriver();
	const store = await RecordStore.open(driver);
	const { entry, updated } = contributionFor(dream, settings, [], 50, "other", now);
	const puts = [
		{ collection: "finance-entries", id: entry.id, data: entry },
		{ collection: "wishlist-dreams", id: dream.id, data: updated },
	];
	await driver.run(
		"CREATE TRIGGER reject_dream BEFORE INSERT ON records WHEN NEW.collection='wishlist-dreams' BEGIN SELECT RAISE(ABORT,'full'); END",
		[],
	);
	await expect(store.applyLocal(puts)).rejects.toThrow();
	expect(await store.get("finance-entries", entry.id)).toBeNull();
	await driver.run("DROP TRIGGER reject_dream", []);
	await store.applyLocal(puts);
	expect(await store.get("finance-entries", entry.id)).toMatchObject({ amount: 50 });
	expect(await store.get("wishlist-dreams", dream.id)).toMatchObject({ savedAmount: 50 });
});
