import { expect, test } from "bun:test";
import { newEntry } from "@personal-os/domain/finance";
import { duplicatePayments, paymentKey } from "./payment-history";
test("duplicate review uses the bill and covered month, not the date paid", () => {
	const payment = newEntry({
		title: "Rent",
		kind: "spend",
		amount: 80,
		billId: "rent",
		billMonth: "2027-01",
	});
	const other = { ...payment, billId: "internet" };
	expect(duplicatePayments([payment, other, { ...payment, billMonth: "2027-02" }]).size).toBe(0);
	expect(
		duplicatePayments([payment, { ...payment, id: "2", at: "2026-12-15" }]).has(
			paymentKey(payment) ?? "",
		),
	).toBe(true);
});
