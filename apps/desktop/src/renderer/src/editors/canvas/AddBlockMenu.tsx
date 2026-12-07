import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuTrigger,
	Icon,
} from '@keska/ui';
import { INSERTABLE_BLOCKS, newBlock } from './blockInsert';
import type { DocumentShell } from './useDocumentShell';

export function AddBlockMenu({
	afterId,
	shell,
	label = 'Add block',
}: {
	afterId: string | null;
	shell: DocumentShell;
	label?: string;
}) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				nativeButton
				render={
					<button type="button" className="epci-add-block" aria-label={label} title={label}>
						<Icon name="Plus" size={14} aria-hidden />
					</button>
				}
			/>
			<DropdownMenuContent align="start">
				<DropdownMenuGroup>
					{INSERTABLE_BLOCKS.map((item) => (
						<DropdownMenuItem
							key={item.id}
							onSelect={() =>
								shell.run([{ op: 'insertBlock', after: afterId, block: newBlock(item.id) }], {
									label: `Add ${item.label.toLowerCase()}`,
								})
							}
						>
							{item.label}
						</DropdownMenuItem>
					))}
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
