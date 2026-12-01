import { Button, Icon, Popover, PopoverContent, PopoverTrigger, TableHeaderCell } from '@keska/ui';
import { ChoiceList } from './ChoiceList';
import { choiceNarrowed } from './choiceFilter';

/**
 * Status column title with the column filter from the table template:
 * a funnel on the header, choices in a popover, and a funnel mark while a choice is narrowed.
 */
export function StatusFilter({
	options,
	selected,
	onChange,
}: {
	options: readonly string[];
	selected: ReadonlySet<string>;
	onChange: (next: Set<string>) => void;
}) {
	return (
		<TableHeaderCell
			title="Status"
			filtered={choiceNarrowed(options, selected)}
			trailing={
				<Popover>
					<PopoverTrigger nativeButton>
						<Button
							type="button"
							variant="ghost"
							size="square-xs"
							aria-label="Filter"
							className="text-muted-foreground hover:bg-transparent"
						>
							<Icon name="Funnel" size={12} />
						</Button>
					</PopoverTrigger>
					<PopoverContent align="start" className="w-56 p-3" side="bottom">
						<ChoiceList label="Status" options={options} selected={selected} onChange={onChange} />
					</PopoverContent>
				</Popover>
			}
		/>
	);
}
