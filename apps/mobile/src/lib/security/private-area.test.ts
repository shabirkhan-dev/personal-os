import { expect, test } from "bun:test";
import { privateArea } from "./private-area";
test("private area covers Home selection and direct links without locking unrelated screens", () => {
	expect(privateArea("/", "health")).toBe("health");
	expect(privateArea("/finance/history", "health")).toBe("finance");
	expect(privateArea("/health/medicines", "overview")).toBe("health");
	expect(privateArea("/security", "finance")).toBeNull();
	expect(privateArea("/", "overview")).toBeNull();
});
