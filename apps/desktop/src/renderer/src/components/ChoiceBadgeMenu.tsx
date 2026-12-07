import {
	Badge,
	Button,
	PopoverMenu,
	PopoverMenuContent,
	PopoverMenuItem,
	PopoverMenuTrigger,
	type BadgeProps,
} from '@keska/ui';

export function ChoiceBadgeMenu({
	label,
	value,
	emptyLabel,
	options,
	tone,
	disabled = false,
	onChange,
}: {
	label: string;
	value: string;
	emptyLabel: string;
	options: Array<{ value: string; label: string; tone?: BadgeProps['tone'] }>;
	tone?: BadgeProps['tone'];
	disabled?: boolean;
	onChange: (value: string) => void;
}) {
	const known = options.some((option) => option.value === value);
	const items = !value || known ? options : [{ value, label: value }, ...options];
	const selected = items.find((option) => option.value === value);

	if (disabled) {
		return (
			<Badge
				variant="outline"
				tone={selected?.tone ?? tone ?? 'neutral'}
				label={selected?.label ?? (value || emptyLabel)}
			/>
		);
	}

	return (
		<PopoverMenu>
			<PopoverMenuTrigger nativeButton>
				<Button
					type="button"
					variant="ghost"
					size="inline"
					aria-label={label}
					className="h-auto max-w-full justify-start px-0"
				>
					<Badge
						variant="filter"
						tone={selected?.tone ?? tone}
						label={selected?.label ?? (value || emptyLabel)}
					/>
				</Button>
			</PopoverMenuTrigger>
			<PopoverMenuContent align="start" className="w-52">
				{items.map((option) => (
					<PopoverMenuItem
						key={option.value}
						checked={option.value === value}
						onClick={() => onChange(option.value)}
					>
						{option.label}
					</PopoverMenuItem>
				))}
			</PopoverMenuContent>
		</PopoverMenu>
	);
}