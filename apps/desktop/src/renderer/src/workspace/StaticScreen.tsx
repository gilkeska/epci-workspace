import type { WorkModuleId, WorkModuleView } from '@epci/client';
import {
	KeskaPage,
	KeskaSection,
	KeskaSummaryGrid,
	KeskaSummaryMetric,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@keska/ui';
import type { ReactNode } from 'react';
import { moduleColumns, moduleSectionTitle } from './workModules';

export function StaticScreen({
	description,
	module,
	metrics = [],
	rows = [],
}: {
	description?: ReactNode;
	module?: WorkModuleId;
	metrics?: WorkModuleView['metrics'];
	rows?: WorkModuleView['rows'];
}) {
	const columns = module ? moduleColumns(module) : null;
	const metricColumns = metrics.length > 3 ? 4 : 3;
	return (
		<KeskaPage measure="constrained" description={description}>
			{metrics.length > 0 ? (
				<KeskaSection title="At a glance" index={0}>
					<KeskaSummaryGrid columns={metricColumns}>
						{metrics.map((metric, index) => (
							<KeskaSummaryMetric
								key={metric.label}
								label={metric.label}
								value={metric.value}
								hint={metric.hint || undefined}
								index={index}
							/>
						))}
					</KeskaSummaryGrid>
				</KeskaSection>
			) : null}
			{module && columns && rows.length > 0 ? (
				<KeskaSection title={moduleSectionTitle(module)} index={1}>
					<Table density="comfortable">
						<TableHeader>
							<TableRow>
								{columns.map((column) => (
									<TableHead key={column}>{column}</TableHead>
								))}
							</TableRow>
						</TableHeader>
						<TableBody>
							{rows.map((row) => (
								<TableRow key={row.id}>
									<TableCell>{row.title}</TableCell>
									<TableCell>{row.detail}</TableCell>
									<TableCell>{row.status}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</KeskaSection>
			) : null}
		</KeskaPage>
	);
}
