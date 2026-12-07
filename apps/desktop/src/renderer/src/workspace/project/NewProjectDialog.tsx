import type { EpciProject, TemplatePreview, WorkspaceClient } from '@epci/client';
import {
	AdvancedSelect,
	Badge,
	Button,
	Callout,
	Checkbox,
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	IconSpinner,
	Input,
} from '@keska/ui';
import { useEffect, useMemo, useState } from 'react';
import { errorMessage } from '../errorMessage';
import { useWorkspaceQuery } from '../useWorkspaceQuery';

/** The client surface the dialog needs. The real WorkspaceClient is passed in by props. */
export type NewProjectClient = Pick<
	WorkspaceClient,
	'listEpciWorkflowTemplates' | 'getEpciWorkflowTemplate' | 'previewTemplate' | 'createProjectFromTemplate'
>;

/** `object:` value that marks a workflow as usable as a project template. */
export const PROJECT_TEMPLATE_OBJECT_TYPE = 'project_template';

/** Input name the project-creation contract reads the project title from. */
export const PROJECT_NAME_INPUT = 'Project name';

function missingClientMethod(name: string): Error {
	return new Error(`The workspace client does not provide ${name}`);
}

export function NewProjectDialog({
	open,
	client,
	onOpenChange,
	onCreated,
}: {
	open: boolean;
	client: NewProjectClient;
	onOpenChange: (open: boolean) => void;
	onCreated: (project: EpciProject) => void;
}) {
	const [templateId, setTemplateId] = useState('');
	const [projectName, setProjectName] = useState('');
	const [values, setValues] = useState<Record<string, string>>({});
	const [excluded, setExcluded] = useState<Record<string, boolean>>({});
	const [busy, setBusy] = useState(false);
	const [createError, setCreateError] = useState<string | null>(null);

	const listQuery = useWorkspaceQuery(`new-project:templates`, () => client.listEpciWorkflowTemplates(), open);
	const templates = useMemo(
		() => (listQuery.data ?? []).filter((item) => item.objectType === PROJECT_TEMPLATE_OBJECT_TYPE),
		[listQuery.data],
	);

	useEffect(() => {
		if (!open) return;
		setProjectName('');
		setValues({});
		setExcluded({});
		setCreateError(null);
	}, [open]);

	useEffect(() => {
		if (!open || templateId || templates.length === 0) return;
		setTemplateId(templates[0]?.id ?? '');
		setValues({});
		setExcluded({});
	}, [open, templateId, templates]);

	const workflowQuery = useWorkspaceQuery(
		`new-project:workflow:${templateId}`,
		() => client.getEpciWorkflowTemplate(templateId),
		Boolean(templateId),
	);
	const workflow = workflowQuery.data;

	const inputs = useMemo(() => {
		const record: Record<string, string> = { [PROJECT_NAME_INPUT]: projectName };
		for (const field of workflow?.inputs ?? []) {
			record[field.name] = excluded[field.name] ? 'false' : (values[field.name] ?? '');
		}
		return record;
	}, [workflow, values, excluded, projectName]);

	const previewQuery = useWorkspaceQuery(
		`new-project:preview:${templateId}:${JSON.stringify(inputs)}`,
		async (): Promise<TemplatePreview> => {
			if (!client.previewTemplate) throw missingClientMethod('previewTemplate');
			return client.previewTemplate(templateId, inputs);
		},
		Boolean(templateId),
	);
	const preview = previewQuery.data;

	async function create() {
		if (!templateId) return;
		if (!client.createProjectFromTemplate) {
			setCreateError(missingClientMethod('createProjectFromTemplate').message);
			return;
		}
		setBusy(true);
		setCreateError(null);
		try {
			const project = await client.createProjectFromTemplate(templateId, inputs);
			onCreated(project);
			onOpenChange(false);
		} catch (reason) {
			setCreateError(errorMessage(reason, 'Could not create the project'));
		} finally {
			setBusy(false);
		}
	}

	const options = templates.map((item) => ({ label: item.title, value: item.id }));

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl">
				<DialogHeader>
					<DialogTitle>New project</DialogTitle>
				</DialogHeader>
				<div className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto py-2">
					{listQuery.status === 'loading' ? (
						<div className="flex items-center gap-2 text-sm text-text-muted">
							<IconSpinner />
							Loading templates
						</div>
					) : listQuery.status === 'error' ? (
						<Callout variant="danger" title="Could not load templates">
							{listQuery.error}
						</Callout>
					) : templates.length === 0 ? (
						<p className="text-sm text-text-muted">
							No project templates. Publish a workflow with <code>object: project_template</code> first.
						</p>
					) : (
						<>
							<AdvancedSelect
								ariaLabel="Template"
								options={options}
								placeholder="Template"
								size="small"
								variant="underline"
								value={templateId}
								onChange={(next) => {
									setTemplateId(String(next));
									setValues({});
									setExcluded({});
								}}
							/>
							<Input
								aria-label={PROJECT_NAME_INPUT}
								placeholder={PROJECT_NAME_INPUT}
								value={projectName}
								onChange={(event) => setProjectName(event.target.value)}
							/>
							{workflowQuery.status === 'loading' ? (
								<div className="flex items-center gap-2 text-sm text-text-muted">
									<IconSpinner />
									Loading template inputs
								</div>
							) : workflowQuery.status === 'error' ? (
								<Callout variant="danger" title="Could not load the template">
									{workflowQuery.error}
								</Callout>
							) : (
								workflow?.inputs.map((field) => (
									<div key={field.name} className="flex items-center gap-2">
										<Checkbox
											aria-label={`Include ${field.name}`}
											checked={!excluded[field.name]}
											onCheckedChange={(checked) =>
												setExcluded((current) => ({ ...current, [field.name]: checked !== true }))
											}
										/>
										<span className="min-w-0 flex-1 truncate text-sm text-foreground">
											{field.name}
											<span className="text-text-muted"> · {field.type}</span>
										</span>
										<Input
											aria-label={field.name}
											className="max-w-48"
											placeholder="Value"
											value={values[field.name] ?? ''}
											disabled={excluded[field.name] === true}
											onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
										/>
									</div>
								))
							)}
							{previewQuery.status === 'error' ? (
								<Callout variant="danger" title="Could not preview the project">
									{previewQuery.error}
								</Callout>
							) : preview ? (
								<PreviewList preview={preview} updating={previewQuery.status === 'loading'} />
							) : (
								<div className="flex items-center gap-2 text-sm text-text-muted">
									<IconSpinner />
									Previewing
								</div>
							)}
						</>
					)}
					{createError ? (
						<Callout variant="danger" title="Could not create the project">
							{createError}
						</Callout>
					) : null}
				</div>
				<DialogFooter>
					<Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={busy || !templateId || previewQuery.status === 'loading' || !preview}
						onClick={() => void create()}
					>
						{busy ? 'Creating' : 'Create project'}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function PreviewList({ preview, updating }: { preview: TemplatePreview; updating: boolean }) {
	const sections: { title: string; items: TemplatePreview['tasks'] }[] = [
		{ title: 'Deliverables', items: preview.deliverables },
		{ title: 'Tasks', items: preview.tasks },
		{ title: 'Studies', items: preview.studies },
	];
	return (
		<div className="flex flex-col gap-3">
			<p className="m-0 text-xs text-text-muted">
				Preview{updating ? ' · updating' : ''}: {preview.deliverables.length} deliverables, {preview.tasks.length}{' '}
				tasks, {preview.studies.length} studies
			</p>
			{sections.map((section) => (
				<section key={section.title}>
					<h3 className="epci-kicker">{section.title}</h3>
					{section.items.length > 0 ? (
						<ul className="m-0 flex list-none flex-col gap-1 p-0">
							{section.items.map((item) => (
								<li key={item.id} className="flex min-w-0 items-center gap-2 text-sm">
									<span className="min-w-0 flex-1 truncate text-text-primary">{item.title}</span>
									{item.owner ? <span className="shrink-0 text-xs text-text-muted">{item.owner}</span> : null}
								</li>
							))}
						</ul>
					) : (
						<p className="m-0 text-sm text-text-muted">None.</p>
					)}
				</section>
			))}
		</div>
	);
}

/** Chip for the project home: the company-data version this project is pinned to. */
export function PinnedCompanyDataChip({ version }: { version: number }) {
	return <Badge tone="info" label={`Pinned company data · v${version}`} />;
}
