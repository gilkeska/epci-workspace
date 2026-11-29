import { createContext, useCallback, useContext, useMemo, useState, type ReactNode, type RefCallback } from 'react';
import { createPortal } from 'react-dom';

type ChromeTargets = {
	leading: HTMLElement | null;
	trailing: HTMLElement | null;
};

const ContentChromeContext = createContext<ChromeTargets>({ leading: null, trailing: null });

/**
 * Workspace chrome service. A screen publishes controls with `ContentChrome`;
 * the shell places `leading` beside the location and `trailing` at the end of the top bar.
 */
export function ContentChromeProvider({
	leading,
	trailing,
	children,
}: ChromeTargets & { children: ReactNode }) {
	const value = useMemo(() => ({ leading, trailing }), [leading, trailing]);
	return <ContentChromeContext.Provider value={value}>{children}</ContentChromeContext.Provider>;
}

export function ContentChrome({ leading, trailing }: { leading?: ReactNode; trailing?: ReactNode }) {
	const targets = useContext(ContentChromeContext);
	return (
		<>
			{targets.leading && leading ? createPortal(leading, targets.leading) : null}
			{targets.trailing && trailing ? createPortal(trailing, targets.trailing) : null}
		</>
	);
}

export function useContentChromeTargets() {
	const [leading, setLeading] = useState<HTMLElement | null>(null);
	const [trailing, setTrailing] = useState<HTMLElement | null>(null);
	const bindLeading = useCallback<RefCallback<HTMLElement>>((node) => {
		setLeading(node);
	}, []);
	const bindTrailing = useCallback<RefCallback<HTMLElement>>((node) => {
		setTrailing(node);
	}, []);
	return { leading, trailing, bindLeading, bindTrailing };
}

/** Slot in the top bar. `display: contents` lets the published controls join that cluster. */
export function ContentChromeSlot({ bind }: { bind: RefCallback<HTMLElement> }) {
	return <div ref={bind} className="contents" />;
}
