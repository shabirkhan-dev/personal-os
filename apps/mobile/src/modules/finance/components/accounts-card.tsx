import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { FilterChip } from "@/components/module-ui";
import { PillButton } from "@/components/ui/pill-button";
import { PoText } from "@/components/ui/po-text";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { formatMoney } from "@/lib/money";
import { dayKey } from "@/lib/day";
import {
	accountBalances,
	cashForecast,
	reconcileAccounts,
	roundCents,
	transfer,
	METHODS,
	METHOD_LABELS,
	type Method,
} from "@personal-os/domain/finance";
import type { FinanceData } from "../hooks/use-finance";
import { postAdjustment, saveSettings } from "../data/finance-actions";
import { Card, CardHead } from "./finance-cards";

export function AccountsCard({
	data,
	balance,
	now,
}: {
	data: FinanceData;
	balance: number;
	now: Date;
}) {
	const balances = accountBalances(data.settings, data.entries);
	const forecast = cashForecast(balance, data.bills, now);
	const [mode, setMode] = useState<"Balances" | "Transfer" | null>(null);
	const [bank, setBank] = useState("");
	const [wallet, setWallet] = useState("");
	const [amount, setAmount] = useState("");
	const [from, setFrom] = useState<Method>("cash");
	const [to, setTo] = useState<Method>("bank");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const cash = roundCents(balance - Number(bank) - Number(wallet));
	const open = (value: "Balances" | "Transfer") => {
		setError("");
		setAmount("");
		setBank(String(balances?.bank ?? 0));
		setWallet(String(balances?.wallet ?? 0));
		setMode(value);
	};
	const submit = async () => {
		if (busy) return;
		setBusy(true);
		try {
			if (mode === "Balances") {
				if (![bank, wallet].every((n) => /^-?\d+(\.\d{1,2})?$/.test(n)))
					throw new Error("Enter both balances with up to two decimal places.");
				await saveSettings(
					reconcileAccounts(data.settings, data.entries, Number(bank), Number(wallet), new Date()),
				);
			} else {
				if (!balances || Number(amount) > balances[from])
					throw new Error("Check the available balance.");
				await postAdjustment((rows) => {
					const current = accountBalances(data.settings, rows);
					if (!current || Number(amount) > current[from])
						throw new Error("Check the available balance.");
					return transfer(from, to, Number(amount));
				});
			}
			setMode(null);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Could not record this change.");
		} finally {
			setBusy(false);
		}
	};
	const picker = (label: string, value: Method, change: (m: Method) => void) => (
		<>
			<PoText variant="row15">{label}</PoText>
			<View style={styles.row}>
				{METHODS.map((m) => (
					<FilterChip
						key={m}
						label={METHOD_LABELS[m]}
						selected={value === m}
						onPress={() => change(m)}
					/>
				))}
			</View>
		</>
	);
	if (data.loading || data.error || !data.settings.setUp) return null;
	return (
		<Card>
			<CardHead title="Accounts" right="Reconcile" onRight={() => open("Balances")} />
			{balances ? (
				<>
					{METHODS.map((m) => (
						<PoText variant="body15" key={m}>
							{METHOD_LABELS[m]} · {formatMoney(balances[m])}
						</PoText>
					))}
					<PillButton
						label="Record transfer"
						variant="secondary"
						onPress={() => open("Transfer")}
					/>
				</>
			) : (
				<PoText variant="meta13">
					Reconcile your accounts to split the current balance of {formatMoney(balance)}.
				</PoText>
			)}
			<PoText variant="row15">{formatMoney(forecast.available)} after unpaid bills</PoText>
			<PoText variant="meta13" tone="textSecondary">
				Reserves {formatMoney(forecast.reserved)} for the next 30 days and arrears from this month
				and last. Excludes other spending and future income.
			</PoText>
			{forecast.occurrences.map((row) => (
				<PoText key={row.id} variant="meta13">
					{dayKey(row.due)} · {row.title} · {formatMoney(row.amount)}
				</PoText>
			))}
			<Sheet
				visible={mode !== null}
				title={mode === "Balances" ? "Reconcile accounts" : "Record a transfer"}
				onClose={() => setMode(null)}
				action={{ label: busy ? "Saving…" : "Save", disabled: busy, onPress: () => void submit() }}
			>
				<View style={styles.body}>
					{mode === "Balances" ? (
						<>
							<PoText variant="body15">
								Split {formatMoney(balance)} as of now. Earlier entries stay in history. Future
								entries adjust these balances.
							</PoText>
							<TextField
								label="Bank"
								value={bank}
								onChangeText={setBank}
								keyboardType="decimal-pad"
							/>
							<TextField
								label="Mobile wallet"
								value={wallet}
								onChangeText={setWallet}
								keyboardType="decimal-pad"
							/>
							{Number.isFinite(cash) ? (
								<PoText variant="row15" tone={cash < 0 ? "textWarning" : "textPrimary"}>
									Remaining cash · {formatMoney(cash)}
								</PoText>
							) : null}
						</>
					) : (
						<>
							<PoText variant="meta13">
								Records a movement between your own accounts. No money is sent.
							</PoText>
							{picker("From", from, setFrom)}
							{picker("To", to, setTo)}
							<TextField
								label="Amount"
								value={amount}
								onChangeText={setAmount}
								keyboardType="decimal-pad"
							/>
						</>
					)}
					{error ? (
						<PoText variant="meta13" tone="textDanger">
							{error}
						</PoText>
					) : null}
				</View>
			</Sheet>
		</Card>
	);
}
const styles = StyleSheet.create({
	row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
	body: { gap: 12 },
});
