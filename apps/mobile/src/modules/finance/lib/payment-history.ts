import { billMonthOf, type Entry } from "@personal-os/domain/finance";

/** Compare the period covered, including prepaid bills recorded in a different month. */
export function paymentKey(entry: Entry) {
	return entry.billId ? `${entry.billId}/${billMonthOf(entry)}` : null;
}
export function duplicatePayments(entries: readonly Entry[]) {
	const seen = new Set<string>();
	const duplicates = new Set<string>();
	for (const entry of entries) {
		const key = paymentKey(entry);
		if (!key) continue;
		if (seen.has(key)) duplicates.add(key);
		seen.add(key);
	}
	return duplicates;
}
