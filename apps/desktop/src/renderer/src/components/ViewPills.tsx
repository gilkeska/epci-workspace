import { TabStrip } from '@keska/ui';

type PillOption<T extends string> = {
	value: T;
	label: string;
	icon?: string;
};

/**
 * One view switch for the workspace. Four choices or fewer stay in the row.
 * More than four keeps the first three and puts the rest behind More, the same
 * overflow TabStrip uses.
 */
export function ViewPills<T extends string>({
	value,
	onChange,
	options,
}: {
	value: T;
	onChange: (value: T) => void;
	options: PillOption<T>[];
}) {
	const overflow = options.length > 4;
	return (
		<TabStrip
			stripOnly
			variant="pill"
			tabsAlign="right"
			className="w-auto!"
			value={value}
			maxVisible={overflow ? 3 : options.length}
			enableMore={overflow}
			tabs={options.map((option) => ({ name: option.value, label: option.label, icon: option.icon }))}
			onChange={(name) => {
				const match = options.find((option) => option.value === name);
				if (match) onChange(match.value);
			}}
		/>
	);
}
