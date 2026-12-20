/// <reference types="bun" />
import { expect, test } from "bun:test";
import { decide, undo, type TurnDeps } from "./agent";
import type { ThreadStore, ToolContent } from "./store";
import type { ToolContext } from "./tool";
const step = (callId: string): ToolContent => ({
	callId,
	name: "add_event",
	input: { title: callId, date: "2026-12-01", note: "" },
	label: "Add",
	status: "pending",
	needsApproval: true,
	result: null,
	cards: [],
});
test("declining an early step persists a result before the next decision", async () => {
	const steps = [step("a"), step("b")];
	const threads: ThreadStore = {
		loadMessages: async () =>
			steps.map((content) => ({ id: content.callId, role: "tool" as const, content })),
		updateTool: async (id, content) => {
			steps[id === "a" ? 0 : 1] = content;
		},
		addMessage: async () => "",
	};
	await decide({ threadId: "t", threads } as TurnDeps, "a", false, async () => {});
	expect(steps[0]?.result).toContain("declined");
	expect(steps[1]?.status).toBe("pending");
});
test("undo checks the full set, preserves later changes and retries partial restores", async () => {
	const rows = new Map<string, unknown>([
		["1", { b: 1, a: 2 }],
		["2", { a: 3 }],
	]);
	const ctx = {
		now: new Date(),
		store: {
			get: async (_: string, id: string) => rows.get(id) ?? null,
			put: async (_: string, id: string) => rows.delete(id),
		},
	} as unknown as ToolContext;
	let saved = false;
	const threads = {
		updateTool: async () => {
			saved = true;
		},
	} as unknown as ThreadStore;
	const found = {
		id: "a",
		content: {
			...step("a"),
			status: "done" as const,
			undo: ["1", "2"].map((id) => ({
				id,
				collection: "items",
				previous: null,
				expected: { a: 2, b: 1 },
			})),
		},
	};
	await expect(undo(ctx, threads, "a", found)).rejects.toThrow("nothing_to_undo");
	expect(rows.size).toBe(2);
	expect(saved).toBeFalse();
	rows.delete("2");
	await undo(ctx, threads, "a", found);
	expect(rows.size).toBe(0);
	expect(saved).toBeTrue();
});
test("resume an approved batch after restart and save undo evidence for accepted steps only", async () => {
	const steps = [step("a"), step("b")];
	const writes: unknown[] = [];
	const deps: TurnDeps = {
		config: { provider: "mock" },
		threadId: "t",
		threads: {
			loadMessages: async () =>
				steps.map((content) => ({ id: content.callId, role: "tool" as const, content })),
			updateTool: async (id, content) => {
				steps[id === "a" ? 0 : 1] = content;
			},
			addMessage: async () => "",
		},
		ctx: {
			now: new Date(),
			context: { timeZone: "UTC" },
			store: {
				list: async () => [],
				get: async () => null,
				put: async (_collection, _id, data) => {
					writes.push(data);
					return true;
				},
				profile: async () => ({ name: null, modules: [], answers: {} }),
				memories: async () => [],
				addMemory: async () => "",
				removeMemories: async () => 0,
			},
		},
	};
	await decide(deps, "a", true, async () => {});
	expect(writes.length).toBe(0);
	await decide({ ...deps }, "b", false, async () => {});
	expect(writes.length).toBe(1);
	expect(steps[0]?.undo?.[0]?.expected).toEqual(writes[0]);
	expect(steps[1]?.status).toBe("declined");
});
