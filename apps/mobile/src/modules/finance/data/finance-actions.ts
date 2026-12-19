import { getRecordStore } from "@/lib/db/database";
import { newEntry, payBillOps, unpaidBill } from "@personal-os/domain/finance";
import { listItems, removeItem, saveItem } from "@/lib/db/collection";
import { monthKey, newId } from "@/lib/day";
import { deleteJson, readJson } from "@/lib/storage/json-file";
import { asArray, asNumber, asString, isRecord } from "@/lib/storage/parse";
import { billMonthOf, budgetTotal, monthLimits, roundCents, rupees } from "../lib/finance-math";
import {
	type Bill,
	type Category,
	CATEGORY_SHORT,
	defaultLimits,
	defaultMinimum,
	defaultSettings,
	type Entry,
	type FinanceSettings,
	type Method,
	type Source,
} from "../lib/finance-model";
import type { SpendItem } from "../lib/parse-finance-line";
import { deleteReceiptPhoto } from "../services/receipt-photo";
import { financeBills, financeEntries, financeSettings, financeSources } from "./collections";

/** Every Finance write. Each saves to the record store, which refreshes the screens and syncs. */

export function saveSettings(settings: FinanceSettings): Promise<void> {
	return saveItem(financeSettings, settings);
}

export type Numbers = {
	balance: number;
	monthlyCost: number;
	monthlyIncome: number;
	salary?: number;
};

/** The empty Home's "Start runway mode": the three numbers, limits split from the month's cost. */
export function setUp(
	settings: FinanceSettings,
	numbers: Numbers,
	now = new Date(),
): Promise<FinanceSettings> {
	// The budget stays as the person set it: no split is made for them (Budget offers one).
	const limits = settings.limits;
	const next: FinanceSettings = {
		...settings,
		setUp: true,
		balance: roundCents(numbers.balance),
		balanceAt: now.toISOString(),
		monthlyCost: roundCents(numbers.monthlyCost),
		monthlyIncome: roundCents(numbers.monthlyIncome),
		salary: roundCents(numbers.salary ?? settings.salary),
		limits,
		minimum: settings.minimum,
		savingsTarget: settings.saved > 0 ? settings.savingsTarget : numbers.monthlyCost * 6,
	};
	return saveSettings(next).then(() => next);
}

/** Edit numbers: a new balance restarts the count from now; the rest just changes. */
export function updateNumbers(
	settings: FinanceSettings,
	currentBalance: number,
	numbers: Numbers,
	now = new Date(),
): Promise<void> {
	const moved = Math.abs(numbers.balance - currentBalance) >= 0.01;
	return saveSettings({
		...settings,
		setUp: true,
		balance: moved ? roundCents(numbers.balance) : settings.balance,
		balanceAt: moved ? now.toISOString() : settings.balanceAt,
		monthlyCost: roundCents(numbers.monthlyCost),
		monthlyIncome: roundCents(numbers.monthlyIncome),
		salary: roundCents(numbers.salary ?? settings.salary),
	});
}

const entry = (fields: Partial<Entry> & Pick<Entry, "kind" | "amount" | "title">) =>
	newEntry(fields);

/** Log spending, one entry per item. */
export async function logSpend(
	items: readonly SpendItem[],
	method: Method,
	options: { receiptUri?: string | null; at?: Date } = {},
): Promise<Entry[]> {
	const at = (options.at ?? new Date()).toISOString();
	const entries: Entry[] = [];
	for (const [index, item] of items.entries()) {
		entries.push(
			entry({
				kind: "spend",
				amount: item.amount,
				title: item.name,
				category: item.category,
				method,
				at,
				receiptUri: index === 0 ? (options.receiptUri ?? null) : null,
			}),
		);
	}
	await Promise.all(entries.map((item) => saveItem(financeEntries, item)));
	return entries;
}

/** The source with this name, made if it doesn't exist yet. */
export async function ensureSource(name: string, halal = true): Promise<Source> {
	const clean = name.trim().slice(0, 40) || "Other income";
	const existing = (await listItems(financeSources)).find(
		(source) => source.name.toLowerCase() === clean.toLowerCase(),
	);
	if (existing) return existing;
	const source: Source = { id: newId(), name: clean, note: "", halal };
	await saveItem(financeSources, source);
	return source;
}

export function saveSource(source: Source): Promise<void> {
	return saveItem(financeSources, source);
}

export async function deleteSource(source: Source): Promise<void> {
	await removeItem(financeSources, source.id);
}

export async function logIncome(input: {
	amount: number;
	title: string;
	source: Source | null;
	clean: boolean;
	method?: Method;
	at?: Date;
}): Promise<Entry> {
	const item = entry({
		kind: "income",
		amount: input.amount,
		title: input.title.trim() || input.source?.name || "Income",
		sourceId: input.source?.id ?? null,
		clean: input.clean && (input.source?.halal ?? true),
		note: input.source ? input.source.name : "",
		method: input.method ?? "bank",
		at: (input.at ?? new Date()).toISOString(),
	});
	await saveItem(financeEntries, item);
	return item;
}

export function updateEntry(item: Entry): Promise<void> {
	return saveItem(financeEntries, item);
}

/** Delete an entry; a paid bill goes back to unpaid for the month the payment covered. */
export async function deleteEntry(item: Entry): Promise<void> {
	await removeItem(financeEntries, item.id);
	if (item.receiptUri) deleteReceiptPhoto(item.receiptUri);
	if (item.billId) {
		const bill = await currentBill(item.billId);
		const month = billMonthOf(item);
		const remaining = await listItems(financeEntries);
		if (
			bill &&
			!remaining.some((other) => other.billId === item.billId && billMonthOf(other) === month)
		)
			await saveItem(financeBills, unpaidBill(bill, month));
	}
}

/**
 * One after another: two entries for the same bill each read the bill fresh, so the second
 * doesn't save over the first with a stale paid list.
 */
export async function deleteEntries(items: readonly Entry[]): Promise<void> {
	await items.reduce<Promise<void>>(
		(previous, item) => previous.then(() => deleteEntry(item)),
		Promise.resolve(),
	);
}

/** A bill as saved now, read fresh so back-to-back writes each see the last one's paid months. */
async function currentBill(id: string): Promise<Bill | undefined> {
	return (await listItems(financeBills)).find((each) => each.id === id);
}

export function saveBill(bill: Bill): Promise<void> {
	return saveItem(financeBills, bill);
}

export function newBill(fields: Omit<Bill, "id" | "paid" | "since">, now = new Date()): Bill {
	return { ...fields, id: newId(), paid: [], since: monthKey(now) };
}

export async function deleteBill(bill: Bill): Promise<void> {
	await removeItem(financeBills, bill.id);
}

/** "Pay Rs 2,400": a spending entry for the bill and the month marked paid. */
export async function payBill(bill: Bill, due: Date, now = new Date()): Promise<Entry> {
	const store = await getRecordStore();
	const current = financeBills.parse(await store.get(financeBills.name, bill.id));
	if (!current) throw new Error("This bill no longer exists.");
	const paid = payBillOps(current, due, now);
	await store.applyLocal([
		{ collection: financeEntries.name, id: paid.entry.id, data: paid.entry },
		{ collection: financeBills.name, id: current.id, data: paid.bill },
	]);
	return paid.entry;
}

/** Interest given away: out of the balance, but not counted as charity. */
export async function giveAwayInterest(amount: number): Promise<Entry> {
	const item = entry({
		kind: "spend",
		amount,
		title: "Interest given away",
		note: "not counted as sadqa",
		category: "giving",
		method: "bank",
		purify: true,
	});
	await saveItem(financeEntries, item);
	return item;
}

export function addSavings(settings: FinanceSettings, amount: number): Promise<void> {
	return saveSettings({ ...settings, saved: roundCents(Math.max(0, settings.saved + amount)) });
}

export function saveLimits(settings: FinanceSettings, limits: Record<Category, number>) {
	return saveSettings({ ...settings, limits });
}

/** The suggested split of the month's cost into budget lines, and the minimum that's always paid. */
export function applySuggestedBudget(settings: FinanceSettings) {
	const limits = defaultLimits(settings.monthlyCost);
	return saveSettings({
		...settings,
		limits,
		minimum: settings.minimum.length ? settings.minimum : defaultMinimum(limits),
	});
}

/** The suggested minimum (food, bills, transport, care basics) from the budget lines. */
export function applySuggestedMinimum(settings: FinanceSettings) {
	const limits =
		budgetTotal(settings.limits) > 0 ? settings.limits : defaultLimits(settings.monthlyCost);
	return saveSettings({ ...settings, minimum: defaultMinimum(limits) });
}

/**
 * Budget's "Move money": take from one budget line and give to another. This one rewrites the
 * standing limits on purpose: it sits next to "Change limits" on the Budget screen, where the
 * person reshapes their monthly budget, so it holds every month until changed again. Wishlist's
 * Add savings is a one-month transfer instead and never comes through here (see `fundDream`).
 */
export function moveMoney(
	settings: FinanceSettings,
	from: Category,
	to: Category,
	amount: number,
): Promise<void> {
	const moved = Math.min(amount, settings.limits[from]);
	return saveLimits(settings, {
		...settings.limits,
		[from]: roundCents(settings.limits[from] - moved),
		[to]: roundCents(settings.limits[to] + moved),
	});
}

/**
 * Wishlist's "Add savings". The money comes from the budget, as a category transfer for this
 * month only: a Dreams entry records `amount` moved from line `from` (so `from` has less left to
 * spend this month, see `monthLimits`) and takes it out of money now, the way cash put in an
 * envelope leaves the wallet. The standing limits are not touched. Returns the entry so the
 * transfer can be undone.
 */
export async function fundDream(
	input: { amount: number; from: Category; dream: string },
	now = new Date(),
): Promise<Entry> {
	if (input.from === "dreams") throw new Error("Pick a budget line other than Dreams.");
	const limits = monthLimits(await currentSettings(), await listItems(financeEntries), now);
	const amount = roundCents(Math.min(input.amount, limits[input.from]));
	if (amount <= 0) throw new Error("That budget line has nothing left to move.");
	const item = entry({
		kind: "spend",
		amount,
		title: `Saved for ${input.dream.trim().slice(0, 60) || "a dream"}`,
		note: `Wishlist · from ${CATEGORY_SHORT[input.from]}`,
		category: "dreams",
		method: "bank",
		movedFrom: input.from,
		at: now.toISOString(),
	});
	await saveItem(financeEntries, item);
	return item;
}

/**
 * Undo a `fundDream`: the entry goes, and with it the month's transfer. Transfers saved before
 * they were kept per month moved the standing limits, so those are moved back here; when the
 * Dreams limit no longer holds the whole amount, nothing changes and the undo fails rather than
 * refund only part of it.
 */
export async function unfundDream(input: {
	entryId: string;
	amount: number;
	from: Category;
}): Promise<void> {
	const item = (await listItems(financeEntries)).find((each) => each.id === input.entryId);
	if (!item) return;
	if (item.movedFrom) {
		await removeItem(financeEntries, item.id);
		return;
	}
	const settings = await currentSettings();
	if (settings.limits.dreams < roundCents(input.amount)) {
		throw new Error(
			`Dreams only has ${rupees(settings.limits.dreams)} of its limit left to put back. Change limits in Finance first.`,
		);
	}
	await removeItem(financeEntries, item.id);
	await moveMoney(settings, "dreams", input.from, input.amount);
}

/** The saved settings, read fresh so back-to-back transfers each see the last one's limits. */
async function currentSettings(): Promise<FinanceSettings> {
	return (await listItems(financeSettings))[0] ?? defaultSettings();
}

// --- the old Finance file -----------------------------------------------------------------------

const OLD_CATEGORIES: Record<string, Category> = {
	food: "food",
	shopping: "shopping",
	transport: "transport",
	bills: "bills",
	other: "other",
};

/**
 * Moves the first Finance's "finance" file (expenses, budget, savings goal) into the record
 * store once, then deletes it. Runway numbers still come from the person.
 */
export async function migrateOldFinance(): Promise<number> {
	const raw = await readJson("finance");
	if (!isRecord(raw)) return 0;
	const existing = new Set((await listItems(financeEntries)).map((item) => item.id));
	const entries = asArray(raw.expenses, (item): Entry | null => {
		if (!isRecord(item)) return null;
		const id = asString(item.id, "");
		const at = asString(item.date, "");
		const amount = asNumber(item.amount, 0);
		if (!id || existing.has(id) || Number.isNaN(Date.parse(at)) || amount <= 0) return null;
		const category = OLD_CATEGORIES[asString(item.category, "other")] ?? "other";
		const receipt = asString(item.receiptUri, "");
		return {
			id,
			kind: "spend",
			amount: roundCents(amount),
			category,
			title: asString(item.note, "").trim().slice(0, 80) || CATEGORY_SHORT[category],
			note: "",
			method: "cash",
			sourceId: null,
			clean: true,
			purify: false,
			billId: null,
			billMonth: null,
			movedFrom: null,
			at,
			receiptUri: receipt || null,
		};
	});
	await Promise.all(entries.map((item) => saveItem(financeEntries, item)));
	if ((await listItems(financeSettings)).length === 0) {
		const base = defaultSettings();
		const budget = asNumber(raw.budget, 0);
		const goal = isRecord(raw.goal) ? raw.goal : null;
		const target = goal ? asNumber(goal.target, 0) : 0;
		const saved = goal
			? asArray(goal.contributions, (item) =>
					isRecord(item) ? Math.max(0, asNumber(item.amount, 0)) : null,
				).reduce((sum, value) => sum + value, 0)
			: 0;
		const monthly = budget > 0 ? budget : base.monthlyCost;
		const limits = defaultLimits(monthly);
		if (budget > 0 || target > 0 || entries.length > 0) {
			await saveSettings({
				...base,
				monthlyCost: monthly,
				limits,
				minimum: defaultMinimum(limits),
				savingsTarget: target > 0 ? target : monthly * 6,
				saved: roundCents(saved),
			});
		}
	}
	await deleteJson("finance");
	return entries.length;
}

let ledgerWrites: Promise<void> = Promise.resolve();
export function postAdjustment(make: (entries: Entry[]) => Entry) {
	const run = ledgerWrites.then(async () => {
		const entries = await listItems(financeEntries);
		await saveItem(financeEntries, make(entries));
	});
	ledgerWrites = run.catch(() => undefined);
	return run;
}
