import { useCallback } from "react";
import { useDreamFunding } from "@/modules/finance";
import { add, undo } from "../data/funding-actions";
import type { Dream } from "../lib/wishlist-model";
export function useDreamSavings() {
	const funding = useDreamFunding();
	const undoAll = useCallback(
		(dream: Dream): Promise<void> =>
			dream.contributions.reduce<Promise<void>>(
				(previous, item) => previous.then(() => undo(dream, item)),
				Promise.resolve(),
			),
		[],
	);

	return { ...funding, add, undo, undoAll };
}
