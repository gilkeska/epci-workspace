import { useCallback, useEffect, useRef, useState } from 'react';
import {
	OpError,
	applyCoalesced,
	applyOps,
	decideAll,
	decideSuggestion,
	isLocked,
	type DocStore,
	type Op,
} from '../engine';

type FocusKey = string;

export function useDocumentShell(store: DocStore) {
	const [renderTick, setRenderTick] = useState(0);
	const [savedPulse, setSavedPulse] = useState(0);
	const focusedField = useRef<FocusKey | null>(null);
	const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	const registerFocus = useCallback((blockId: string, field: string, focused: boolean) => {
		const key = `${blockId}:${field}`;
		if (focused) focusedField.current = key;
		else if (focusedField.current === key) focusedField.current = null;
	}, []);

	const onStoreChange = useCallback((_s: DocStore, silent: boolean) => {
		if (silent) {
			if (saveTimer.current) clearTimeout(saveTimer.current);
			saveTimer.current = setTimeout(() => setSavedPulse((n) => n + 1), 0);
			return;
		}
		setRenderTick((n) => n + 1);
		setSavedPulse((n) => n + 1);
	}, []);

	useEffect(() => {
		store.onChange = onStoreChange;
		return () => {
			store.onChange = undefined;
		};
	}, [store, onStoreChange]);

	const run = useCallback(
		(ops: Op[], opts: { label?: string; by?: string } = {}) => {
			try {
				applyOps(store, ops, { by: 'ola', ...opts });
				return true;
			} catch (e) {
				if (e instanceof OpError) return false;
				throw e;
			}
		},
		[store],
	);

	const typeEdit = useCallback(
		(op: Op, key: FocusKey) => {
			try {
				applyCoalesced(store, op, key, { by: 'ola' });
			} catch (e) {
				if (!(e instanceof OpError)) throw e;
			}
		},
		[store],
	);

	const acceptSuggestion = useCallback(
		(id: string, { force = false } = {}) => {
			try {
				decideSuggestion(store, id, true, { force, by: 'ola' });
			} catch (e) {
				if (!(e instanceof OpError)) throw e;
			}
		},
		[store],
	);

	const rejectSuggestion = useCallback(
		(id: string) => {
			decideSuggestion(store, id, false, { by: 'ola' });
		},
		[store],
	);

	const acceptAllSuggestions = useCallback(() => {
		decideAll(store, true, { by: 'ola' });
	}, [store]);

	const rejectAllSuggestions = useCallback(() => {
		decideAll(store, false, { by: 'ola' });
	}, [store]);

	return {
		renderTick,
		savedPulse,
		readOnly: isLocked(store.doc),
		registerFocus,
		run,
		typeEdit,
		acceptSuggestion,
		rejectSuggestion,
		acceptAllSuggestions,
		rejectAllSuggestions,
	};
}

export type DocumentShell = ReturnType<typeof useDocumentShell>;