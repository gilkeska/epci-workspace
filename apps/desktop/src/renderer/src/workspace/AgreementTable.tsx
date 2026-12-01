import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@keska/ui';
import { OpenCell } from '../components/OpenCell';
import { formatWindow } from './format';

export type FrameSummary = {
	id: string;
	title: string;
	agreementNumber: string;
	startDate: string;
	endDate: string;
};

export function AgreementTable({
	frames,
	projectCounts,
	onOpen,
	fill = false,
}: {
	frames: FrameSummary[];
	projectCounts: Record<string, number>;
	onOpen: (id: string) => void;
	/** Fill the page when the table is the scrolling body. The master plan index leaves this off. */
	fill?: boolean;
}) {
	return (
		<Table density="comfortable" fill={fill}>
			<TableHeader>
				<TableRow>
					<TableHead>Agreement</TableHead>
					<TableHead>Title</TableHead>
					<TableHead>Window</TableHead>
					<TableHead>Projects</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{frames.map((frame) => (
					<TableRow key={frame.id} onClick={() => onOpen(frame.id)}>
						<TableCell>
							<OpenCell label={frame.agreementNumber} onOpen={() => onOpen(frame.id)} />
						</TableCell>
						<TableCell>{frame.title}</TableCell>
						<TableCell>{formatWindow(frame.startDate, frame.endDate)}</TableCell>
						<TableCell>{projectCounts[frame.id] ?? 0}</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
