/// <reference types="bun" />
import { expect, test } from "bun:test";
import { availableSteps, parseStep, parseProduct, pauseReason, restocked } from "./model";
const step = parseStep({
	id: "s",
	name: "Cleanse",
	routine: "morning",
	area: "face",
	productId: "p",
})!;
const product = parseProduct({ id: "p", name: "Wash", openedOn: "2026-10-01", unavailable: true })!;
test("out of stock and missing products pause only linked steps", () => {
	const free = { ...step, id: "other", productId: null };
	expect(availableSteps([step, free], [product])).toEqual([free]);
	expect(pauseReason(step, [])).toBe("Product missing");
	expect(availableSteps([step], [restocked(product, "2026-11-02")])).toEqual([step]);
});
test("restocking cannot clear a reaction flag", () => {
	const flagged = parseProduct({ ...product, reaction: "  Redness " })!;
	const fresh = restocked(flagged, "2026-11-02");
	expect(fresh.reaction).toBe("Redness");
	expect(pauseReason(step, [fresh])).toBe("Reaction reported");
	expect(availableSteps([step], [{ ...fresh, reaction: "" }])).toEqual([step]);
});
