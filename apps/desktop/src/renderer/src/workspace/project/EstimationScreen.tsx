import type { WorkModuleView } from '@epci/client';
import {
	Badge,
	KeskaPage,
	KeskaSection,
	KeskaSummaryGrid,
	KeskaSummaryMetric,
	ScrollAreaWide,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@keska/ui';
import { ObjectTile } from '../../components/ObjectTile';
import { statusTone } from '../recordMarks';
import { ofType } from './objects';

function disciplineIcon(discipline: string): string {
	if (discipline === 'Mechanical') return 'Wrench';
	if (discipline === 'Welding') return 'HardHat';
	if (discipline === 'Construction') return 'Building2';
	if (discipline === 'Inspection') return 'Eye';
	if (discipline === 'Electrical') return 'Activity';
	return 'FlaskConical';
}

export function EstimationScreen({ view }: { view: WorkModuleView }) {
	const lines = ofType(view.objects, 'estimate-line');
	const total = lines.reduce((sum, line) => sum + line.hours, 0);
	const disciplines = new Set(lines.map((line) => line.discipline).filter(Boolean)).size;
	return (
		<KeskaPage measure="fluid">
			<ScrollAreaWide contentClassName="mx-auto flex w-full max-w-6xl flex-col gap-6">
				<KeskaSection title="Summary" index={0}>
					<KeskaSummaryGrid columns={3}>
						<KeskaSummaryMetric
							label="Total hours"
							value={total.toLocaleString('en-US')}
							hint="From the line items"
							index={0}
						/>
						<KeskaSummaryMetric label="Line items" value={String(lines.length)} index={1} />
						<KeskaSummaryMetric label="Disciplines" value={String(disciplines)} index={2} />
					</KeskaSummaryGrid>
				</KeskaSection>
				<KeskaSection title="Work breakdown" index={1}>
					<Table density="comfortable">
						<TableHeader>
							<TableRow>
								<TableHead>Item</TableHead>
								<TableHead>Discipline</TableHead>
								<TableHead>Hours</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{lines.map((line) => (
								<TableRow key={line.id}>
									<TableCell>
										<span className="inline-flex items-center gap-2">
											<ObjectTile name={disciplineIcon(line.discipline)} />
											{line.title}
										</span>
									</TableCell>
									<TableCell>{line.discipline}</TableCell>
									<TableCell>{line.hours.toLocaleString('en-US')}</TableCell>
									<TableCell>
										<Badge tone={statusTone(line.status)} label={line.status} />
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</KeskaSection>
			</ScrollAreaWide>
		</KeskaPage>
	);
}
