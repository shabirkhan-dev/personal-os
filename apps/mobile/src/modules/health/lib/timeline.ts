import { addDays, dayKey } from "@/lib/day";
import { clockOf, minutesOf } from "@/modules/home/lib/module-day";
import {
	READING_LABELS,
	READING_UNITS,
	SYMPTOM_LABELS,
	type Reading,
	type Symptom,
	type Checkup,
	type DoseLog,
	type Medicine,
	type LabResult,
	type HealthRecord,
} from "./health-model";

export const TYPES = [
	"Medication",
	"Symptoms",
	"Sleep",
	"Visits",
	"Readings",
	"Labs",
	"Records",
] as const;
type Kind = (typeof TYPES)[number];
type Row = {
	id: string;
	kind: Kind;
	title: string;
	source: string;
	day: string;
	minute?: number;
	note?: string;
};
type History = {
	readings: readonly Reading[];
	symptoms: readonly Symptom[];
	checkups: readonly Checkup[];
	doses: readonly DoseLog[];
	medicines: readonly Pick<Medicine, "id" | "name">[];
	labs: readonly LabResult[];
	records: readonly HealthRecord[];
};
const sources = {
	manual: "Manual entry",
	"health-connect": "Health Connect",
	healthkit: "Apple Health",
};
export function timeline(
	data: History,
	sleep: readonly { id: string; bedAt: string; wakeAt: string }[],
) {
	const rows: Row[] = [];
	const medicines = new Map(data.medicines.map((m) => [m.id, m.name]));
	for (const dose of data.doses) {
		const at = new Date(dose.at);
		rows.push({
			id: "dose-" + dose.id,
			day: dose.day,
			kind: "Medication",
			minute: dose.minutes,
			title: (medicines.get(dose.medicineId) ?? "Former medicine") + " · " + dose.status,
			source: "Dose log · scheduled time",
			note: `Recorded ${dayKey(at)} at ${clockOf(minutesOf(at))}`,
		});
	}
	for (const symptom of data.symptoms)
		rows.push({
			id: "symptom-" + symptom.id,
			day: symptom.day,
			kind: "Symptoms",
			minute: minutesOf(new Date(symptom.at)),
			title: SYMPTOM_LABELS[symptom.kind] + " · " + symptom.severity + "/3",
			source: "Symptom log",
			note: symptom.note,
		});
	for (const row of data.readings) {
		const at = new Date(row.at);
		rows.push({
			id: "reading-" + row.id,
			day: dayKey(at),
			minute: minutesOf(at),
			kind: row.kind === "sleep" ? "Sleep" : "Readings",
			title: `${READING_LABELS[row.kind]} · ${row.value}${row.value2 === null ? "" : "/" + row.value2} ${READING_UNITS[row.kind]}`,
			source: sources[row.source],
			note: [row.context, row.note].filter(Boolean).join(" · "),
		});
	}
	for (const log of sleep) {
		const minutes = Math.round((Date.parse(log.wakeAt) - Date.parse(log.bedAt)) / 60000);
		if (minutes > 0)
			rows.push({
				id: "night-" + log.id,
				day: log.id,
				minute: minutesOf(new Date(log.wakeAt)),
				kind: "Sleep",
				title: `Sleep · ${minutes} min`,
				source: "Daily Life · wake time",
			});
	}
	for (const visit of data.checkups)
		rows.push({
			id: "visit-" + visit.id,
			day: visit.on,
			kind: "Visits",
			title: visit.title + (visit.done ? " · completed" : " · scheduled"),
			source: "Checkups",
			note: visit.note,
		});
	for (const lab of data.labs)
		rows.push({
			id: "lab-" + lab.id,
			day: lab.on,
			kind: "Labs",
			title: `${lab.test} · ${lab.value} ${lab.unit}`,
			source: "Lab entry",
		});
	for (const record of data.records)
		rows.push({
			id: "record-" + record.id,
			day: record.on,
			kind: "Records",
			title: record.title,
			source: "Health records",
			note: record.note,
		});
	return rows.sort(
		(a, b) =>
			b.day.localeCompare(a.day) || (b.minute ?? -1) - (a.minute ?? -1) || a.id.localeCompare(b.id),
	);
}
export function historyRows(
	rows: readonly Row[],
	now: Date,
	days: number,
	kind: Kind | "All",
	query: string,
) {
	const end = dayKey(now);
	const start = days ? dayKey(addDays(now, 1 - days)) : "";
	const text = query.trim().toLowerCase();
	return rows.filter(
		(row) =>
			row.day >= start &&
			row.day <= end &&
			(kind === "All" || row.kind === kind) &&
			[row.title, row.note, row.source, row.day].join(" ").toLowerCase().includes(text),
	);
}
