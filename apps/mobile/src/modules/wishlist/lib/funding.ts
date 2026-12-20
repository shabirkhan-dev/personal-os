import { newId } from "@personal-os/domain/dates";
import {
	type Entry,
	type FinanceSettings,
	type Bill,
	type Category,
	CATEGORY_SHORT,
	lineRoom,
	newEntry,
	roundCents,
	balanceNow,
	cashForecast,
	monthlyCost,
	budgetTotal,
} from "@personal-os/domain/finance";
import { amountLeft, type Dream } from "@personal-os/domain/wishlist";

export function buyingRoom(
	settings: FinanceSettings,
	entries: readonly Entry[],
	bills: readonly Bill[],
	now: Date,
) {
	const projection = cashForecast(balanceNow(settings, entries), bills, now);
	const room = lineRoom(settings, entries, now);
	const budget = roundCents(budgetTotal(room) - room.dreams);
	const cash = roundCents(projection.available - settings.saved);
	const monthly = Math.max(0, roundCents(settings.monthlyIncome - monthlyCost(settings)));
	return {
		cash,
		budget,
		reserved: projection.reserved,
		protectedSavings: settings.saved,
		available: Math.max(0, Math.min(cash, budget)),
		monthly,
	};
}

export function contributionFor(
	dream: Dream,
	settings: FinanceSettings,
	entries: readonly Entry[],
	amount: number,
	from: Category,
	now: Date,
) {
	if (!settings.setUp || from === "dreams") throw new Error("Choose an active spending line.");
	if (!Number.isFinite(amount) || amount <= 0 || roundCents(amount) !== amount || amount > 1e9)
		throw new Error("Check the savings amount.");
	if (dream.status === "got" || amount > amountLeft(dream))
		throw new Error("This exceeds what is left to save.");
	const room = lineRoom(settings, entries, now);
	if (amount > Math.min(room[from], settings.limits[from]))
		throw new Error("The budget changed. Check the remaining room.");
	const entry = newEntry(
		{
			kind: "spend",
			amount,
			title: `Saved for ${dream.name.slice(0, 60)}`,
			note: `Wishlist · from ${CATEGORY_SHORT[from]}`,
			category: "dreams",
			method: "bank",
			movedFrom: from,
		},
		now,
	);
	const contribution = { id: newId(), amount, at: entry.at, entryId: entry.id, from };
	const updated: Dream = {
		...dream,
		status: dream.status === "want" ? "saving" : dream.status,
		contributions: [...dream.contributions, contribution],
		savedAmount: roundCents(dream.savedAmount + amount),
	};
	return { entry, contribution, updated };
}
