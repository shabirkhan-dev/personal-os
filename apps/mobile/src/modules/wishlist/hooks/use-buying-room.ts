import { useFinance } from "@/modules/finance/hooks/use-finance";
import { useAppLock } from "@/lib/security/app-lock";
import { useOnboardingStore } from "@/modules/onboarding/store/onboarding-store";
import { useNow } from "@/lib/use-now";
import { buyingRoom } from "../lib/funding";

export function useBuyingRoom() {
	const finance = useFinance();
	const enabled = useOnboardingStore((state) => state.modules.includes("finance"));
	const privateMode = useAppLock(
		(state) => !state.hydrated || (state.settings.enabled && state.settings.privateModules),
	);
	const now = useNow();
	if (!enabled || privateMode || finance.loading || finance.error || !finance.settings.setUp)
		return null;
	return buyingRoom(finance.settings, finance.entries, finance.bills, now);
}
