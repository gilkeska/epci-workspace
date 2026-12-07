/**
 * Display helpers for dates and people (spec 6.1 A/G/H): relative dates
 * ("2 min ago") with the absolute time on hover, never ISO; people as
 * avatar + first name with the full name and role on hover, sparkle for
 * the agent.
 */

function parseDate(iso: string): Date | null {
	if (!iso) return null;
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** Absolute, human-readable date/time for hover titles. Never ISO. */
export function absoluteTime(iso: string, now: Date = new Date()): string {
	const date = parseDate(iso);
	if (!date) return iso;
	const sameDay = date.toDateString() === now.toDateString();
	return date.toLocaleString('en-GB', {
		day: 'numeric',
		month: 'short',
		year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
		hour: sameDay ? '2-digit' : undefined,
		minute: sameDay ? '2-digit' : undefined,
	});
}

/** Relative date ("2 min ago") for display; absolute stays on hover title. */
export function relativeTime(iso: string, now: Date = new Date()): string {
	const date = parseDate(iso);
	if (!date) return iso;
	const diffMs = now.getTime() - date.getTime();
	if (diffMs < 0) return absoluteTime(iso, now);
	const minutes = Math.floor(diffMs / 60_000);
	if (minutes < 1) return 'just now';
	if (minutes < 60) return `${minutes} min ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours} h ago`;
	const days = Math.floor(hours / 24);
	if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
	const weeks = Math.floor(days / 7);
	if (weeks < 4) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
	const months = Math.floor(days / 30);
	if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
	const years = Math.floor(days / 365);
	return `${years} year${years === 1 ? '' : 's'} ago`;
}

export function firstName(fullName: string): string {
	return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export type PersonDisplay = { firstName: string; fullName: string; role: string | null };

/** Person display model: first name shown, full name + role on hover. */
export function personDisplay(name: string, role?: string | null): PersonDisplay {
	return { firstName: firstName(name), fullName: name, role: role ?? null };
}

/** Hover title for a person: "Ola Berg · Emergency planning". */
export function personTitle(display: PersonDisplay, isAgent = false): string {
	if (isAgent) return `${display.fullName} · Agent`;
	return display.role ? `${display.fullName} · ${display.role}` : display.fullName;
}
