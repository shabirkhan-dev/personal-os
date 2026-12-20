/** An offline line drawing in a 100 × 100 view box. No executable markup or network references. */
export function parseDrawing(raw: unknown): number[][] | undefined {
	if (!Array.isArray(raw) || !raw.length || raw.length > 16) return;
	const lines: number[][] = [];
	for (const line of raw) {
		if (
			!Array.isArray(line) ||
			line.length < 4 ||
			line.length > 48 ||
			line.length % 2 ||
			!line.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
		)
			return;
		lines.push(line);
	}
	return lines;
}
