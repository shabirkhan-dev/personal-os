import { getRecordStore } from "@/lib/db/database";
import { listItems } from "@/lib/db/collection";
import { financeEntries, financeSettings } from "@/modules/finance/data/collections";
import { isFinanceCategory } from "@/modules/finance";
import { roundCents } from "@personal-os/domain/finance";
import type { Contribution, Dream } from "../lib/wishlist-model";
import { contributionFor } from "../lib/funding";
import { wishlistDreams } from "./collections";

let writes: Promise<unknown> = Promise.resolve();
function serialize<T>(action: () => Promise<T>) {
	const run = writes.then(action);
	writes = run.catch(() => undefined);
	return run;
}
async function load(id: string) {
	const [dreams, settings, entries] = await Promise.all([
		listItems(wishlistDreams),
		listItems(financeSettings),
		listItems(financeEntries),
	]);
	const dream = dreams.find((item) => item.id === id);
	if (!dream) throw new Error("This goal no longer exists.");
	return { dream, settings: settings[0], entries };
}

export function add(dream: Dream, amount: number, from: string) {
	return serialize(async () => {
		const fresh = await load(dream.id);
		if (!fresh.settings || !isFinanceCategory(from)) throw new Error("Choose a budget line.");
		const { entry, contribution, updated } = contributionFor(
			fresh.dream,
			fresh.settings,
			fresh.entries,
			amount,
			from,
			new Date(),
		);
		await (
			await getRecordStore()
		).applyLocal([
			{ collection: financeEntries.name, id: entry.id, data: entry },
			{ collection: wishlistDreams.name, id: dream.id, data: updated },
		]);
		return contribution;
	});
}
export function undo(dream: Dream, contribution: Contribution) {
	return serialize(async () => {
		const fresh = await load(dream.id);
		const current = fresh.dream.contributions.find((row) => row.id === contribution.id);
		if (!current) return;
		const entry = fresh.entries.find((row) => row.id === current.entryId);
		const contributions = fresh.dream.contributions.filter((row) => row.id !== current.id);
		const updated = {
			...fresh.dream,
			contributions,
			savedAmount: roundCents(contributions.reduce((sum, item) => sum + item.amount, 0)),
		};
		const puts: { collection: string; id: string; data: unknown }[] = [
			{ collection: wishlistDreams.name, id: dream.id, data: updated },
		];
		if (entry) {
			if (entry.category !== "dreams" || entry.amount !== current.amount || entry.kind !== "spend")
				throw new Error("The linked Finance entry changed. Check History first.");
			if (!entry.movedFrom) {
				const settings = fresh.settings;
				const from = current.from;
				if (
					!settings ||
					!from ||
					!isFinanceCategory(from) ||
					from === "dreams" ||
					settings.limits.dreams < current.amount
				)
					throw new Error("Review the original Dreams budget before undoing this transfer.");
				const limits = {
					...settings.limits,
					dreams: roundCents(settings.limits.dreams - current.amount),
					[from]: roundCents(settings.limits[from] + current.amount),
				};
				puts.push({
					collection: financeSettings.name,
					id: settings.id,
					data: { ...settings, limits },
				});
			}
		}
		await (
			await getRecordStore()
		).applyLocal(puts, entry ? [{ collection: financeEntries.name, id: entry.id }] : []);
	});
}
