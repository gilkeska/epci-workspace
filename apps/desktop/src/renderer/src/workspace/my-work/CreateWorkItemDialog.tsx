import type { Project } from '@epci/client';
import {
	AdvancedSelect,
	Button,
	DateRangePicker,
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Input,
} from '@keska/ui';
import { useEffect, useState } from 'react';

function todayIso() {
	return new Date().toISOString().slice(0, 10);
}

export function CreateWorkItemDialog({
	open,
	projects,
	defaultProjectTitle,
	onOpenChange,
	onCreate,
}: {
	open: boolean;
	projects: Project[];
	defaultProjectTitle: string;
	onOpenChange: (open: boolean) => void;
	onCreate: (input: {
		title: string;
		projectTitle: string;
		startDate: string;
		endDate: string;
	}) => Promise<void>;
}) {
	const [title, setTitle] = useState('');
	const [projectTitle, setProjectTitle] = useState(defaultProjectTitle);
	const [schedule, setSchedule] = useState<[string, string] | null>(() => [todayIso(), todayIso()]);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		if (!open) return;
		const today = todayIso();
		setTitle('');
		setProjectTitle(defaultProjectTitle);
		setSchedule([today, today]);
	}, [defaultProjectTitle, open]);

	const projectOptions = projects.map((project) => ({ label: project.title, value: project.title }));

	async function submit() {
		const trimmed = title.trim();
		if (!trimmed) return;
		const today = todayIso();
		const startDate = schedule?.[0] ?? today;
		const endDate = schedule?.[1] ?? startDate;
		setBusy(true);
		try {
			await onCreate({ title: trimmed, projectTitle, startDate, endDate });
			onOpenChange(false);
		} finally {
			setBusy(false);
		}
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>New task</DialogTitle>
				</DialogHeader>
				<div className="flex flex-col gap-3 py-2">
					<Input
						autoFocus
						placeholder="Title"
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === 'Enter' && title.trim()) void submit();
						}}
					/>
					<AdvancedSelect
						ariaLabel="Project"
						options={projectOptions}
						placeholder="Project"
						size="small"
						variant="underline"
						value={projectTitle}
						onChange={(next) => setProjectTitle(String(next))}
					/>
					<DateRangePicker
						placeholder="Schedule"
						size="small"
						triggerVariant="underline"
						value={schedule}
						onChange={setSchedule}
					/>
				</div>
				<DialogFooter>
					<Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button type="button" disabled={busy || !title.trim()} onClick={() => void submit()}>
						Create
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}