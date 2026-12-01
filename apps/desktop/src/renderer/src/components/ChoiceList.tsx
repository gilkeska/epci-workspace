import { Button, Checkbox } from '@keska/ui';
import { choiceNarrowed, toggleChoice } from './choiceFilter';

export function ChoiceList({
	label,
	options,
	selected,
	onChange,
}: {
	label: string;
	options: readonly string[];
	selected: ReadonlySet<string>;
	onChange: (next: Set<string>) => void;
}) {
	const narrowed = choiceNarrowed(options, selected);
	return (
		<>
			<p className="mb-2 text-xs font-medium text-foreground">{label}</p>
			<div className="flex flex-col gap-2">
				{options.map((option) => (
					<div key={option} className="flex items-center gap-2 text-sm">
						<Checkbox
							aria-label={`Filter ${option}`}
							checked={selected.size === 0 || selected.has(option)}
							onCheckedChange={(checked) => onChange(toggleChoice(options, selected, option, checked === true))}
						/>
						<span className="truncate">{option}</span>
					</div>
				))}
			</div>
			{narrowed ? (
				<Button type="button" variant="ghost" size="small" className="mt-3 w-full" onClick={() => onChange(new Set())}>
					Clear filter
				</Button>
			) : null}
		</>
	);
}
