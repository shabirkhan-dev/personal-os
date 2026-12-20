/// <reference types="bun" />
import { expect, test } from "bun:test";
import {
	accountBalances,
	balanceNow,
	byCategory,
	cashForecast,
	defaultSettings,
	incomes,
	newEntry,
	parseEntry,
	parseSettings,
	reconcileAccounts,
	refund,
	refundable,
	spends,
	total,
	transfer,
} from "./index";
const start = new Date(2026, 0, 1);
const now = new Date(2026, 0, 2);
const settings = reconcileAccounts(
	{ ...defaultSettings(start), balance: 1000 },
	[],
	500,
	200,
	start,
);
const purchase = newEntry({ title: "Lunch", kind: "spend", amount: 70, category: "food" }, now);
test("account splits survive parsing and transfers preserve net balance", () => {
	const entry = transfer("bank", "wallet", 110, now);
	const rows = [entry, purchase];
	expect(parseEntry(entry)).toEqual(entry);
	expect(accountBalances(parseSettings(settings)!, rows)).toEqual({
		bank: 390,
		wallet: 310,
		cash: 230,
	});
	expect(balanceNow(settings, rows)).toBe(930);
	expect(total(spends(rows))).toBe(70);
	expect(incomes(rows)).toEqual([]);
	expect(() => transfer("cash", "cash", 20)).toThrow();
	expect(accountBalances({ ...settings, balanceAt: now.toISOString() }, rows)).toBeNull();
});
test("partial refunds restore the original account and category without counting as earnings", () => {
	const credit = refund(purchase.id, [purchase], 30.15, now);
	expect(parseEntry(credit)).toEqual(credit);
	const rows = [purchase, credit];
	expect(refundable(purchase, rows)).toBe(39.85);
	expect(() => refund(purchase.id, rows, 40)).toThrow();
	expect(incomes(rows)).toEqual([]);
	expect(byCategory(rows).food).toBe(39.85);
	expect(byCategory(spends(rows)).food).toBe(39.85);
	expect(balanceNow(settings, rows)).toBe(960.15);
	expect(accountBalances(settings, rows)?.cash).toBe(260.15);
});
test("cash forecast includes unpaid arrears and a short-month repeat exactly once", () => {
	const bill = {
		id: "rent",
		name: "Rent",
		provider: "",
		category: "bills" as const,
		amount: 150,
		dueDay: 31,
		since: "2025-12",
		paid: ["2026-01"],
	};
	const view = cashForecast(1000, [bill], new Date(2026, 0, 31));
	expect(view.occurrences.map((item) => item.id)).toEqual(["rent-2025-12", "rent-2026-02"]);
	expect(view.available).toBe(700);
	expect(view.occurrences[1]?.due.getDate()).toBe(28);
});
