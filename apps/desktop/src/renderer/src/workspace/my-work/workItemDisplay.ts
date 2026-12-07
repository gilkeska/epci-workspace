/** Stable human ref for work items (e.g. W-0142) from mock ids. */
export function workItemRef(id: string): string {
	let hash = 0;
	for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return `W-${String(hash % 10000).padStart(4, '0')}`;
}