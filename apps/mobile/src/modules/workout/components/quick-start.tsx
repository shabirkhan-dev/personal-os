import { useEffect, useState } from "react";
import { PillButton } from "@/components/ui/pill-button";
import { ListCard, ListRow } from "@/components/module-ui";
import { Sheet } from "@/components/ui/sheet";
import { templateRoutes } from "@/modules/templates/navigation";
import { useLiveSession } from "../hooks/live-store";
import { startSession } from "../hooks/live-actions";
import { QUICK, templateById } from "../lib/library";
import { SPORT_LABELS } from "../lib/training-model";
import { trainingRoutes } from "../navigation";

export function QuickStart({ first }: { first: boolean }) {
	const [open, setOpen] = useState(false);
	const live = useLiveSession((state) => state.data);
	const hydrate = useLiveSession((state) => state.hydrate);
	useEffect(() => {
		void hydrate();
	}, [hydrate]);
	return (
		<>
			{live ? (
				<PillButton
					label={
						"Resume · " + (live.snapshot?.title ?? templateById(live.template)?.title ?? "Workout")
					}
					onPress={() => startSession(live.template)}
				/>
			) : null}
			<ListCard>
				<ListRow
					title="Quick start"
					subtitle="Choose a ready-made session"
					icon={{ name: "Filled/Play", tone: "accentDefault", tile: "accentSubtle" }}
					onPress={() => setOpen(true)}
					chevron
				/>
				<ListRow
					title="Pick exercises"
					subtitle="Start now or save a routine"
					icon={{ name: "Dumbbell", tone: "accentDefault", tile: "accentSubtle" }}
					onPress={trainingRoutes.exercises}
					chevron
				/>
				<ListRow
					title="Build a program"
					icon={{ name: "List", tone: "accentDefault", tile: "accentSubtle" }}
					onPress={() => trainingRoutes.builder()}
					chevron
					last={!first}
				/>
				{first ? (
					<ListRow
						title="Import or use an AI prompt"
						icon={{ name: "Download", tone: "accentDefault", tile: "accentSubtle" }}
						onPress={() => templateRoutes.browse("training")}
						chevron
						last
					/>
				) : null}
			</ListCard>
			<Sheet visible={open} title="Quick start" onClose={() => setOpen(false)}>
				{QUICK.map((item, index) => (
					<ListRow
						key={item.id}
						title={item.title}
						subtitle={SPORT_LABELS[item.sport]}
						value={item.short}
						onPress={() => {
							setOpen(false);
							startSession(item.id);
						}}
						last={index === QUICK.length - 1}
					/>
				))}
			</Sheet>
		</>
	);
}
