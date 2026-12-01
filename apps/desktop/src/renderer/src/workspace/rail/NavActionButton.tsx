import { Button, Icon } from '@keska/ui';

export function NavActionButton({
	label,
	icon,
	onClick,
}: {
	label: string;
	icon: 'Plus' | 'Archive' | 'Pencil';
	onClick: () => void;
}) {
	return (
		<Button
			type="button"
			variant="ghost"
			size="square-sm"
			className="text-text-secondary hover:text-text-primary"
			aria-label={label}
			title={label}
			onMouseDown={(event) => {
				event.preventDefault();
			}}
			onClick={(event) => {
				event.stopPropagation();
				onClick();
			}}
		>
			<Icon name={icon} size={14} strokeWidth={1.75} />
		</Button>
	);
}
