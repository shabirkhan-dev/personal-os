import type { Planned, TakenDose } from "./reminder-plan";
import { dayKeyOf } from "./reminder-plan";

type Pending = { identifier: string; content: { data?: Record<string, unknown> | null } };
export function scheduleVersion(plan: Planned, exact: boolean, snooze: number) {
	return JSON.stringify([
		plan.when,
		plan.title,
		plan.body,
		plan.actions,
		plan.critical,
		plan.url,
		plan.data,
		exact,
		snooze,
	]);
}
export function reconcile(
	kind: string,
	plans: readonly Planned[],
	pending: readonly Pending[],
	exact: boolean,
	snooze: number,
	force = false,
) {
	const wanted = new Map(plans.map((plan) => [kind + "." + plan.id, plan]));
	const remove: string[] = [];
	for (const request of pending) {
		const data = request.content.data;
		if (data?.kind !== kind) continue;
		const next = wanted.get(request.identifier);
		if (!next) remove.push(request.identifier);
		else if (!force && data.version === scheduleVersion(next, exact, snooze))
			wanted.delete(request.identifier);
	}
	// Scheduling the same identifier replaces the existing alarm. Never clear an entire group first.
	return { remove, write: [...wanted.values()] };
}

export function doseDay(value: unknown, delivered: number) {
	return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
		? value
		: dayKeyOf(new Date(delivered));
}
export function staleDose(
	data: Record<string, unknown>,
	active: readonly { id: string; active: boolean; times: readonly number[] }[],
	marked: readonly TakenDose[],
) {
	const medicine = active.find((m) => m.id === data.medicineId);
	const minutes = Number(data.minutes);
	return (
		!medicine?.active ||
		!medicine.times.includes(minutes) ||
		marked.some(
			(row) =>
				row.medicineId === data.medicineId && row.minutes === minutes && row.day === data.day,
		)
	);
}
type Ledger = {
	getMeta: (key: string) => Promise<string | null>;
	setMeta: (key: string, value: string) => Promise<void>;
};
const key = "reminder-receipts-v1";
let queue: Promise<void> = Promise.resolve();
export function handleOnce(store: Ledger, id: string, act: () => Promise<void>) {
	const run = queue.then(async () => {
		const raw = await store.getMeta(key);
		let ids: string[] = [];
		if (raw) {
			try {
				const decoded: unknown = JSON.parse(raw);
				if (Array.isArray(decoded)) ids = decoded.filter((v) => typeof v === "string");
			} catch {
				/* malformed device metadata is replaceable */
			}
		}
		if (ids.includes(id)) return;
		await act();
		await store.setMeta(key, JSON.stringify([...ids.slice(-127), id]));
	});
	queue = run.catch(() => undefined);
	return run;
}
