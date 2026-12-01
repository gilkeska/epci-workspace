import type { WorkModuleId } from '@epci/client';
import { ViewPills } from '../components/ViewPills';
import { MODULE_ICONS } from './objectIcons';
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
		<ViewPills
			value={value}
			onChange={onChange}
			options={modules.map((module) => ({
				value: module.id,
				label: module.label,
				icon: MODULE_ICONS[module.id],
			}))}
		/>
	);
}
