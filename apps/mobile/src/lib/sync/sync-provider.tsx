import { useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { AppState } from "react-native";
import { bridgeStoreToQueries } from "@/lib/db/collection";
import { getRecordStore } from "@/lib/db/database";
import { useAuth } from "@/modules/auth";
import { claimStore, createSyncEngine, type SyncEngine, type SyncState } from "./sync-engine";
import { apiTransport } from "./sync-transport";

/** Local writes are batched for a moment before they are pushed. */
const PUSH_DELAY_MS = 3_000;
const PERIODIC_MS = 5 * 60_000;

type SyncContextValue = SyncState & {
	counts: { pending: number; failed: number } | null;
	/** Pushes and pulls now; resolves when done (rejects offline). */
	syncNow: (retryFailed?: boolean) => Promise<void>;
};

const idle: SyncState = { status: "idle", lastSyncedAt: null, error: null };
const SyncContext = createContext<SyncContextValue>({
	...idle,
	counts: null,
	syncNow: async () => undefined,
});

/**
 * Keeps the on-device record store in step with the API: after sign-in, when the app comes
 * back to the foreground, a few seconds after local changes, and every few minutes.
 * Offline it does nothing harmful; changes wait and go out on the next successful sync.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();
	const { status, token, user } = useAuth();
	const tokenRef = useRef(token);
	useEffect(() => {
		tokenRef.current = token;
	}, [token]);
	const [engine, setEngine] = useState<SyncEngine | null>(null);
	const [state, setState] = useState<SyncState>(idle);
	const userId = status === "signed-in" ? (user?.id ?? null) : null;
	const [claimedBy, setClaimedBy] = useState<string | null>(null);

	useEffect(() => {
		let unbridge: (() => void) | undefined;
		let cancelled = false;
		getRecordStore()
			.then((store) => {
				if (cancelled) return;
				unbridge = bridgeStoreToQueries(store, queryClient);
			})
			.catch((error: unknown) => console.error("[sync] could not open the local database", error));
		return () => {
			cancelled = true;
			unbridge?.();
		};
	}, [queryClient]);

	useEffect(
		() =>
			engine?.subscribe((next) =>
				setState((previous) => ({
					...next,
					lastSyncedAt: next.lastSyncedAt ?? previous.lastSyncedAt,
				})),
			),
		[engine],
	);

	const ready = engine !== null && userId !== null && claimedBy === userId;

	const syncNow = useCallback(
		async (retryFailed = false) => {
			if (!engine || !ready) throw new Error("Sign in to sync");
			if (retryFailed) await engine.retryFailed();
			else await engine.sync();
		},
		[engine, ready],
	);

	const syncQuietly = useCallback(() => {
		if (!engine || !ready) return;
		engine.sync().catch((error: unknown) => console.warn("[sync] will retry later", error));
	}, [engine, ready]);

	// The signed-in account claims the local records before anything is pushed.
	useEffect(() => {
		setEngine(null);
		setClaimedBy(null);
		setState(idle);
		if (!userId) return;
		let cancelled = false;
		getRecordStore()
			.then(async (store) => {
				if (cancelled) return;
				await claimStore(store, userId);
				const completed = await store.getMeta("sync.completed");
				if (cancelled) return;
				setState({ ...idle, lastSyncedAt: completed ? Number(completed) : null });
				setEngine(
					createSyncEngine({
						store,
						active: () => !cancelled,
						transport: apiTransport(() => (cancelled ? null : tokenRef.current)),
					}),
				);
				setClaimedBy(userId);
			})
			.catch((error: unknown) => console.error("[sync] could not prepare local records", error));
		return () => {
			cancelled = true;
		};
	}, [userId]);

	useEffect(() => {
		if (!ready) return;
		syncQuietly();
		const appState = AppState.addEventListener("change", (next) => {
			if (next === "active") syncQuietly();
		});
		const timer = setInterval(syncQuietly, PERIODIC_MS);
		return () => {
			appState.remove();
			clearInterval(timer);
		};
	}, [ready, syncQuietly]);

	useEffect(() => {
		if (!ready) return;
		let disposed = false;
		let pending: ReturnType<typeof setTimeout> | null = null;
		let unsubscribe: (() => void) | undefined;
		getRecordStore()
			.then((store) => {
				if (disposed) return;
				unsubscribe = store.subscribe(() => {
					if (pending) clearTimeout(pending);
					pending = setTimeout(syncQuietly, PUSH_DELAY_MS);
				});
			})
			.catch((error: unknown) => console.error("[sync] could not watch local changes", error));
		return () => {
			disposed = true;
			if (pending) clearTimeout(pending);
			unsubscribe?.();
		};
	}, [ready, syncQuietly]);

	const [counts, setCounts] = useState<SyncContextValue["counts"]>(null);
	// Acknowledgements do not emit collection updates. Refresh after engine transitions too.
	useEffect(() => {
		let disposed = false;
		let version = 0;
		let unsubscribe: (() => void) | undefined;
		setCounts(null);
		if (!ready) return;
		getRecordStore()
			.then((store) => {
				if (disposed) return;
				const refresh = () => {
					const request = ++version;
					store
						.backupCounts()
						.then((next) => {
							if (!disposed && request === version) setCounts(next);
						})
						.catch(() => {
							if (!disposed && request === version) setCounts(null);
						});
				};
				const stopStore = store.subscribe(refresh);
				const stopEngine = engine.subscribe(refresh);
				unsubscribe = () => {
					stopStore();
					stopEngine();
				};
				refresh();
			})
			.catch((error: unknown) => console.warn("[sync] could not read pending changes", error));
		return () => {
			disposed = true;
			unsubscribe?.();
		};
	}, [ready, engine]);
	const value = useMemo(
		() => ({ ...(ready ? state : idle), counts: ready ? counts : null, syncNow }),
		[ready, state, counts, syncNow],
	);
	return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
	return useContext(SyncContext);
}
