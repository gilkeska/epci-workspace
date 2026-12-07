import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from '@keska/ui';
import { DEMO_PEOPLE, personName } from './demoData';

/** Person cell or owner: opens a menu and writes the chosen id. */
export function PersonAssignMenu({
	personId,
	disabled,
	emptyLabel = 'Assign',
	onChange,
}: {
	personId: string | null | undefined;
	disabled?: boolean;
	emptyLabel?: string;
	onChange: (personId: string | null) => void;
}) {
	const name = personName(personId);
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				nativeButton
				render={
					<button
						type="button"
						className={`epci-assign${name ? '' : ' is-empty'}`}
						disabled={disabled}
						aria-label={name ? `Assigned to ${name}` : emptyLabel}
					>
						{name ?? emptyLabel}
					</button>
				}
			/>
			<DropdownMenuContent align="start" className="min-w-[12rem]">
				<DropdownMenuGroup>
					<DropdownMenuLabel>Assign to</DropdownMenuLabel>
					{Object.entries(DEMO_PEOPLE).map(([id, person]) => (
						<DropdownMenuItem key={id} onClick={() => onChange(id)} onSelect={() => onChange(id)}>
							{person.n}
						</DropdownMenuItem>
					))}
					<DropdownMenuItem onClick={() => onChange(null)} onSelect={() => onChange(null)}>
						Unassign
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
