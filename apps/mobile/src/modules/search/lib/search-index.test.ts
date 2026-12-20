/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { type SearchEntry, searchEntries, rememberSearch } from "./search-index";

const entry = (title: string, subtitle = "", module = "Food"): SearchEntry => ({
	id: title,
	module,
	title,
	subtitle,
	href: "/",
});

const all = [
	entry("Chicken karahi", "45 min · 4 servings"),
	entry("Karachi trip", "Rs 12,000", "Money"),
	entry("Vitamin D", "energy", "Health"),
	entry("Café latte", "coffee"),
];

describe("search", () => {
	test("an empty query finds nothing", () => {
		expect(searchEntries(all, "   ")).toEqual([]);
	});

	test("a title that starts with the word comes first", () => {
		expect(searchEntries(all, "kara").map((item) => item.title)).toEqual([
			"Karachi trip",
			"Chicken karahi",
		]);
	});

	test("every word must match somewhere", () => {
		expect(searchEntries(all, "chicken min").map((item) => item.title)).toEqual(["Chicken karahi"]);
		expect(searchEntries(all, "chicken money")).toEqual([]);
	});

	test("matches the module name and ignores accents", () => {
		expect(searchEntries(all, "health")[0]?.title).toBe("Vitamin D");
		expect(searchEntries(all, "cafe")[0]?.title).toBe("Café latte");
	});
});

test("recent searches are trimmed, unique and bounded", () => {
	expect(rememberSearch(["tea", "a", "b", "c", "d", "e"], " Tea ")).toEqual([
		"Tea",
		"a",
		"b",
		"c",
		"d",
	]);
	expect(rememberSearch([], "  ")).toEqual([]);
});
test("local date filters include the first day and omit future and undated results", () => {
	const now = new Date(2026, 0, 3, 0, 1);
	const rows = ["2025-12-27", "2025-12-28", "2026-01-03", "2026-01-04"].map((day) => ({
		id: day,
		title: "Coffee",
		module: "Food",
		subtitle: "",
		day,
		href: "/" + day,
	}));
	expect(searchEntries([...rows, ...all], "", 40, "7 days", now).map((item) => item.day)).toEqual([
		"2026-01-03",
		"2025-12-28",
	]);
	expect(searchEntries(rows, "coffee 2025-12-27")[0]?.href).toBe("/2025-12-27");
	expect(searchEntries(rows, "coffee 2025-12-27", 40, "7 days", now)).toHaveLength(0);
});
