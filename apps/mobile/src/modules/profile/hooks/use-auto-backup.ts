import { useAuth } from "@/modules/auth";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { usePoTheme } from "@/theme";
import { runAutoBackup } from "../services/backup";

/** Writes the daily backup (when it's on) shortly after the app opens or comes back. */
export function useAutoBackup(): void {
	const { user, status } = useAuth();
	const owner = user?.id ?? null;
	const { preference } = usePoTheme();
	useEffect(() => {
		if (Platform.OS === "web" || status === "loading" || status === "offline") return;
		const backup = () =>
			runAutoBackup(preference, owner).catch((error: unknown) =>
				console.warn("[backup] automatic backup didn't run", error),
			);
		const timer = setTimeout(backup, 8000);
		const subscription = AppState.addEventListener("change", (state) => {
			if (state === "active") void backup();
		});
		return () => {
			clearTimeout(timer);
			subscription.remove();
		};
	}, [preference, owner, status]);
}
