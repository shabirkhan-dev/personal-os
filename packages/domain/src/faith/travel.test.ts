/// <reference types="bun" />
import { test, expect } from "bun:test";
import {
	beginTravel,
	defaultSettings,
	endTravel,
	parseSettings,
	type FaithSettings,
} from "./model";

test("travel uses calculated times and restores personal choices after a restart", () => {
	const home: FaithSettings = {
		...defaultSettings(),
		setUp: true,
		zone: "Asia/Karachi",
		manual: { fajr: 305 },
		prayers: ["fajr"],
		asr: "hanafi",
	};
	const away = {
		...beginTravel(home),
		zone: "Europe/London",
		place: { latitude: 51, longitude: 0, name: "London" },
		reminderLead: 25,
	};
	expect(away.manual).toEqual({});
	const restart = parseSettings(beginTravel(away))!;
	expect(endTravel(restart)).toEqual({ ...home, home: null, reminderLead: 25 });
});
test("ignore a home snapshot with missing times and no location", () => {
	expect(parseSettings({ home: { manual: {} } })?.home).toBeNull();
});
