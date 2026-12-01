/** An empty set means every option. Selecting every option clears the set again. */
export function toggleChoice(
	options: readonly string[],
	selected: ReadonlySet<string>,
	option: string,
	checked: boolean,
): Set<string> {
	const base = selected.size === 0 ? new Set(options) : new Set(selected);
	if (checked) base.add(option);
	else base.delete(option);
	return base.size === options.length ? new Set() : base;
}

export function choiceNarrowed(options: readonly string[], selected: ReadonlySet<string>): boolean {
	return selected.size > 0 && selected.size < options.length;
}
