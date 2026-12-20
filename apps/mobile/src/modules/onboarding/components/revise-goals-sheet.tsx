import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { PoText } from "@/components/ui/po-text";
import { FilterChip } from "@/components/module-ui";
import { goalOptions, MAX_GOALS, moduleOptions } from "../lib/options";
import { modulesForGoals, toggleRankedGoal, useOnboardingStore } from "../store/onboarding-store";
import { saveAnswers } from "../store/answers-storage";

export function ReviseGoalsSheet({ onClose }: { onClose: () => void }) {
	const saved = useOnboardingStore((state) => state.goals);
	const modules = useOnboardingStore((state) => state.modules);
	const [goals, setGoals] = useState(saved);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const suggested = moduleOptions.filter(
		(item) => modulesForGoals(goals).includes(item.id) && !modules.includes(item.id),
	);
	const save = async () => {
		if (busy) return;
		setBusy(true);
		try {
			await saveAnswers({ ...useOnboardingStore.getState(), goals });
			useOnboardingStore.setState({ goals });
			onClose();
		} catch {
			setFailed(true);
			setBusy(false);
		}
	};
	return (
		<Sheet
			visible
			title="Revise goals"
			onClose={() => {
				if (!busy) onClose();
			}}
			action={{ label: "Save", disabled: busy, onPress: () => void save() }}
		>
			<PoText variant="meta13" tone="textSecondary">
				Choose up to {MAX_GOALS} in priority order. Tap a goal again to remove it. Your modules,
				reminders and logs stay as they are.
			</PoText>
			{goalOptions.map((item) => {
				const rank = goals.indexOf(item.id) + 1;
				return (
					<FilterChip
						key={item.id}
						label={rank ? rank + " · " + item.label : item.label}
						selected={rank > 0}
						onPress={() => {
							if (!busy) setGoals((current) => toggleRankedGoal(current, item.id));
						}}
					/>
				);
			})}
			{suggested.length ? (
				<PoText variant="meta13">
					Available in Manage modules · {suggested.map((item) => item.label).join(", ")}
				</PoText>
			) : null}
			{failed ? (
				<PoText variant="meta13" tone="textWarning">
					Could not save goals. Try again.
				</PoText>
			) : null}
		</Sheet>
	);
}
