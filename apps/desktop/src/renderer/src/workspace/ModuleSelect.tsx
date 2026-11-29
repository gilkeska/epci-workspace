import type { WorkModuleId } from '@epci/client';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@keska/ui';
import { modulesForScope } from './workModules';

export function ModuleSelect({
	scopeKind,
	value,
	onChange,
}: {
	scopeKind: 'project' | 'phase';
	value: WorkModuleId;
	onChange: (module: WorkModuleId) => void;
}) {
	const modules = modulesForScope(scopeKind);
	return (
		<Select
			value={value}
			onValueChange={(next) => {
				if (next && modules.some((module) => module.id === next)) onChange(next as WorkModuleId);
			}}
		>
			<SelectTrigger variant="ghost" size="small" aria-label="Module" className="w-auto min-w-32">
				{modules.find((module) => module.id === value)?.label}
			</SelectTrigger>
			<SelectContent align="end">
				{modules.map((module) => (
					<SelectItem key={module.id} value={module.id}>
						{module.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
