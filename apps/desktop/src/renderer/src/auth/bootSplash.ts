import { useLayoutEffect } from 'react';

const BOOT_ID = 'epci-boot';

/** A session check may take this long before the screen gives up and shows sign-in. */
export const BOOT_LIMIT_MS = 8_000;

/** Remove the static boot mark. Nothing in the page is allowed to keep it up. */
export function syncBootSplash(doc: Document = document): void {
	doc.getElementById(BOOT_ID)?.remove();
}

/**
 * The boot mark lives outside React. Drop it in the same commit as the first
 * screen, before the browser paints, so the image never fades or remounts.
 */
export function BootSplash() {
	useLayoutEffect(() => {
		syncBootSplash();
	});
	return null;
}
