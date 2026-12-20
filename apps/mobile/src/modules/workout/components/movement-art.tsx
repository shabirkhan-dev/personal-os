import Svg, { Circle, Path } from "react-native-svg";
import { usePoTheme } from "@/theme";

// Compact sport pictograms, also used when a hosted image can't load.
const art: Record<string, string> = {
	run: "M57 25a7 7 0 1 1 1 0 M54 36 42 57 58 66 66 85 M43 56 31 73 14 71 M29 42 43 31 54 36 64 47 80 37",
	boxing:
		"M50 25a7 7 0 1 1 1 0 M48 35 39 58 61 62 72 83 M39 58 23 82 M48 35 78 35 M82 41a6 6 0 1 1 1 0 M45 35 32 48 30 30 M30 30a6 6 0 1 1 1 0",
	gym: "M28 72 72 28 M16 60 40 84 M10 70 30 90 M60 16 84 40 M70 10 90 30",
	swimming:
		"M69 48a7 7 0 1 1 1 0 M16 55 56 46 38 26 22 36 M11 66q10 8 20 0t20 0t20 0t18 0 M16 79q9 6 18 0t18 0t18 0t14 0",
	push: "M76 44a7 7 0 1 1 1 0 M12 73 61 44 64 72 73 72 M60 46 46 71",
	pull: "M13 15H87 M28 15 30 33 50 46 70 33 72 15 M50 36a6 6 0 1 1 1 0 M50 46V67L38 86 M50 67 63 86",
	squat: "M54 29a7 7 0 1 1 1 0 M48 39 32 60H63L55 81H69 M48 39 78 39 M31 60 48 67 40 81",
	mobility:
		"M50 32a7 7 0 1 1 1 0 M50 43V65 M50 45 30 38 20 21 M50 45 70 38 80 21 M50 65 24 72 62 82 M50 65 76 72 38 82",
	cycle:
		"M26 80a15 15 0 1 1 1 0 M76 80a15 15 0 1 1 1 0 M60 24a6 6 0 1 1 1 0 M51 32 36 46 52 56 48 72 M51 32 62 46H75 M26 65 36 46 M76 65 68 46",
	conditioning: "M50 28a7 7 0 1 1 1 0 M50 38V59L27 82 M50 59 73 82 M17 24 50 43 83 24",
};
const alias: Record<string, string> = {
	calisthenics: "push",
	running: "run",
	walk: "run",
	"mountain-run": "run",
	"shadow-boxing": "boxing",
	handstand: "push",
	yoga: "mobility",
	lunge: "squat",
	core: "push",
	row: "pull",
	hinge: "gym",
	"vertical-push": "gym",
	dip: "pull",
	lever: "pull",
};
export function MovementArt({ kind, drawing }: { kind: string; drawing?: number[][] }) {
	const { colors } = usePoTheme();
	const path =
		drawing?.map((line) => "M" + line.join(" ")).join(" ") ?? art[alias[kind] ?? kind] ?? art.gym;
	return (
		<Svg width="100%" height="100%" viewBox="0 0 100 100">
			<Circle cx={50} cy={50} r={45} fill={colors.accentDefault} opacity={0.09} />
			<Circle
				cx={50}
				cy={50}
				r={44}
				stroke={colors.accentDefault}
				strokeWidth={1}
				opacity={0.22}
				fill="none"
			/>
			<Path
				d={path}
				stroke={colors.accentDefault}
				fill="none"
				strokeWidth={drawing ? 3 : 5}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</Svg>
	);
}
