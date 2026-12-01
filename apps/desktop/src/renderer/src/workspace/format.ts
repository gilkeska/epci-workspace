function parseIso(iso: string): { year: string; month: string; day: string; date: Date } | null {
	const [year, month, day] = iso.split('-');
	if (!year || !month || !day) return null;
	const date = new Date(Number(year), Number(month) - 1, Number(day));
	if (Number.isNaN(date.getTime())) return null;
	return { year, month, day, date };
}

/** Calendar date as day/month/year. */
export function formatDay(iso: string): string {
	const parsed = parseIso(iso);
	if (!parsed) return iso;
	return `${parsed.day}/${parsed.month}/${parsed.year}`;
}

/** Day rail on a diary post: "16 Apr" and "Thursday, 2026". */
export function formatDiaryDay(iso: string): { day: string; detail: string } | null {
	const parsed = parseIso(iso);
	if (!parsed) return null;
	const weekday = parsed.date.toLocaleDateString('en-GB', { weekday: 'long' });
	const yearLabel = parsed.date.toLocaleDateString('en-GB', { year: 'numeric' });
	return {
		day: parsed.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
		detail: `${weekday}, ${yearLabel}`,
	};
}

/** A short day and month, for cards and diary posts. */
export function formatWhen(iso: string): string {
	const parsed = parseIso(iso);
	if (!parsed) return iso;
	return parsed.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Inclusive window, or a single day when the ends match. */
export function formatWindow(start: string, end: string): string {
	if (!start && !end) return '';
	if (!end || start === end) return formatDay(start || end);
	if (!start) return formatDay(end);
	return `${formatDay(start)} – ${formatDay(end)}`;
}
