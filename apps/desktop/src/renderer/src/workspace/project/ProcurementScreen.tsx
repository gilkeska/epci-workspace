import type { WorkModuleView } from '@epci/client';
import { Badge, KeskaPage, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@keska/ui';
import { useState } from 'react';
import { ViewPills } from '../../components/ViewPills';
import { statusTone } from '../recordMarks';
import { ofType } from './objects';

export function ProcurementScreen({ view }: { view: WorkModuleView }) {
	const [tab, setTab] = useState<'items' | 'requisitions'>('items');
	const items = ofType(view.objects, 'material');
	const requisitions = ofType(view.objects, 'requisition');
	return (
		<KeskaPage measure="fluid">
			<div className="flex min-h-0 flex-1 flex-col gap-4">
				<ViewPills
					value={tab}
					onChange={setTab}
					options={[
						{ value: 'items', label: 'Items', icon: 'Box' },
						{ value: 'requisitions', label: 'Requisitions', icon: 'Package' },
					]}
				/>
				<Table density="comfortable" fill>
					<TableHeader>
						<TableRow>
							{tab === 'items' ? (
								<>
									<TableHead>Material</TableHead>
									<TableHead>Quantity</TableHead>
									<TableHead>Need date</TableHead>
								</>
							) : (
								<>
									<TableHead>Title</TableHead>
									<TableHead>Discipline</TableHead>
									<TableHead>Stage</TableHead>
								</>
							)}
						</TableRow>
					</TableHeader>
					<TableBody>
						{tab === 'items'
							? items.map((row) => (
									<TableRow key={row.id}>
										<TableCell>{row.title}</TableCell>
										<TableCell>
											{row.quantity} {row.unit}
										</TableCell>
										<TableCell>{row.needDate}</TableCell>
									</TableRow>
								))
							: requisitions.map((row) => (
									<TableRow key={row.id}>
										<TableCell>{row.title}</TableCell>
										<TableCell>{row.discipline}</TableCell>
										<TableCell>
											<Badge tone={statusTone(row.stage)} label={row.stage} />
										</TableCell>
									</TableRow>
								))}
					</TableBody>
				</Table>
			</div>
		</KeskaPage>
	);
}
