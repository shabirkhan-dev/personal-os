export const identity = (...fields: string[]) =>
	JSON.stringify(fields.map((text) => text.trim().replace(/\s+/g, " ").toLowerCase()));
export function distinct<T>(rows: readonly T[], key: (row: T) => string) {
	const seen = new Set<string>();
	return rows.filter((row) => {
		const value = key(row);
		if (seen.has(value)) return false;
		seen.add(value);
		return true;
	});
}
export function selectedLimits<T extends string>(
	limits: Record<T, number>,
	incoming: Record<string, number>,
	ids: readonly string[],
) {
	const result = { ...limits };
	for (const key of Object.keys(limits) as T[]) {
		const amount = incoming[key];
		if (ids.includes("line-" + key) && amount && amount > 0) result[key] = amount;
	}
	return result;
}
