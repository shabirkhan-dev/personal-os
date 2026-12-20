import { addDays, monthKey, startOfDay } from "../dates";
import { balanceNow, dueIn, roundCents } from "./math";
import { type Bill, type Entry, type FinanceSettings, type Method, METHOD_LABELS } from "./model";
import { newEntry } from "./ops";

export function accountBalances(settings: FinanceSettings, entries: readonly Entry[]) {
	const split = settings.accounts;
	if (!split || split.at !== settings.balanceAt) return null;
	const balances = {
		bank: split.bank,
		wallet: split.wallet,
		cash: roundCents(settings.balance - split.bank - split.wallet),
	};
	for (const row of entries) {
		if (Date.parse(row.at) <= Date.parse(settings.balanceAt)) continue;
		const delta = row.kind === "spend" || row.kind === "transfer" ? -row.amount : row.amount;
		balances[row.method] = roundCents(balances[row.method] + delta);
		if (row.kind === "transfer" && row.destination)
			balances[row.destination] = roundCents(balances[row.destination] + row.amount);
	}
	return balances;
}
export function reconcileAccounts(
	settings: FinanceSettings,
	entries: readonly Entry[],
	bank: number,
	wallet: number,
	now: Date,
) {
	const balance = balanceNow(settings, entries);
	if (
		![bank, wallet, balance, balance - bank - wallet].every(
			(n) => Number.isFinite(n) && Math.abs(n) <= 1e9,
		)
	)
		throw new Error("Check the account balances.");
	const at = now.toISOString();
	return {
		...settings,
		balance,
		balanceAt: at,
		accounts: { bank: roundCents(bank), wallet: roundCents(wallet), at },
	};
}
const validAmount = (amount: number) =>
	Number.isFinite(amount) && amount > 0 && amount <= 1e9 && roundCents(amount) === amount;
export function transfer(from: Method, to: Method, amount: number, now = new Date()) {
	if (from === to || !validAmount(amount))
		throw new Error("Choose different accounts and enter a positive amount.");
	return newEntry(
		{
			kind: "transfer",
			method: from,
			destination: to,
			amount,
			title: METHOD_LABELS[from] + " → " + METHOD_LABELS[to],
		},
		now,
	);
}
export function refundable(item: Entry, entries: readonly Entry[]) {
	if (item.kind !== "spend" || item.billId || item.purify || item.category === "dreams") return 0;
	return Math.max(
		0,
		roundCents(
			item.amount -
				entries.reduce((sum, row) => (row.refundOf === item.id ? sum + row.amount : sum), 0),
		),
	);
}
export function refund(id: string, entries: readonly Entry[], amount: number, now = new Date()) {
	const source = entries.find((row) => row.id === id);
	if (!source || !validAmount(amount) || amount > refundable(source, entries))
		throw new Error("Check the remaining refundable amount.");
	return newEntry(
		{
			kind: "refund",
			refundOf: id,
			category: source.category,
			method: source.method,
			title: "Refund · " + source.title,
			amount,
		},
		now,
	);
}

/** Reserve current and prior month arrears, plus each unpaid occurrence in the next 30 days. */
export function cashForecast(balance: number, bills: readonly Bill[], now: Date) {
	const start = startOfDay(now);
	const end = addDays(start, 30);
	const occurrences: { id: string; title: string; amount: number; due: Date }[] = [];
	for (const bill of bills) {
		const first = bill.since ?? [...bill.paid].sort()[0] ?? monthKey(start);
		for (let offset = -1; offset <= 2; offset++) {
			const due = dueIn(bill, now.getFullYear(), now.getMonth() + offset);
			const month = monthKey(due);
			if (month < first || due >= end || bill.paid.includes(month)) continue;
			occurrences.push({ id: bill.id + "-" + month, title: bill.name, amount: bill.amount, due });
		}
	}
	occurrences.sort((a, b) => a.due.getTime() - b.due.getTime());
	const reserved = roundCents(occurrences.reduce((sum, item) => sum + item.amount, 0));
	return { occurrences, reserved, available: roundCents(balance - reserved) };
}
