import { Button, Icon, Popover, PopoverContent, PopoverTrigger } from '@keska/ui';
import { ChoiceList } from './ChoiceList';

/** The list toolbar Filter button: an outline control, with the choices in a popover. */
export function FilterButton({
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
	return (
		<Popover>
			<PopoverTrigger nativeButton>
				<Button type="button" variant="outline" size="small">
					<Icon aria-hidden name="Funnel" size={12} />
					Filter
				</Button>
			</PopoverTrigger>
			<PopoverContent align="start" className="w-64 p-3" side="bottom">
				<ChoiceList label={label} options={options} selected={selected} onChange={onChange} />
			</PopoverContent>
		</Popover>
	);
}
