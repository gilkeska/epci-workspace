/**
 * Read-only view of the workflow markdown grammar (spec §9) for previewing
 * and instantiating workflow templates.
 *
 * The writing parser (`parseWorkflowMarkdown` / `printWorkflowMarkdown`,
 * owned by WorkflowStudio and the estimator in the sibling platform
 * checkout) is never touched here; this module only reads the documented
 * format (`#` title, prose, `object:`, `## Inputs`, `## Conditions`,
 * `## Work`; inputs as `- name | kind` lines; work items as `###`
 * headings with `kind:` / `owner:` / `when:` / `repeat:` / `depends:` /
 * `new:` / `existing:` fields, deeper headings are child items). See the
 * format description in `seed/workflows.ts`.
 */

export interface WorkflowInputDef {
	name: string;
	type: string;
}

export interface WorkflowWorkItem {
	id: string;
	parentId: string;
	title: string;
	kind: string;
	owner: string;
	repeat: string;
	when: string;
	depends: string;
	creates: string;
	existing: string;
}

export interface ParsedWorkflow {
	title: string;
	description: string;
	objectType: string;
	inputs: WorkflowInputDef[];
	conditions: WorkflowInputDef[];
	items: WorkflowWorkItem[];
}

const FIELD_KEYS = new Set(['kind', 'owner', 'when', 'repeat', 'depends', 'new', 'existing']);

function slug(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

function parseInputLine(lineText: string): WorkflowInputDef | null {
	const match = /^- (.+?) \| (.*)$/.exec(lineText.trim());
	if (!match) return null;
	return { name: match[1]!.trim(), type: match[2]!.trim() };
}

export function parseWorkflowMarkdown(markdown: string): ParsedWorkflow {
	const lines = markdown.split('\n');
	let title = '';
	let objectType = '';
	let mode: 'top' | 'inputs' | 'conditions' | 'work' = 'top';
	const descriptionLines: string[] = [];
	const inputs: WorkflowInputDef[] = [];
	const conditions: WorkflowInputDef[] = [];
	const items: WorkflowWorkItem[] = [];
	let current: WorkflowWorkItem | null = null;
	let parents: WorkflowWorkItem[] = [];

	for (const raw of lines) {
		const line = raw.trimEnd();
		const trimmed = line.trim();
		if (trimmed.startsWith('# ')) {
			title = trimmed.slice(2).trim();
			continue;
		}
		if (trimmed === '## Inputs') {
			mode = 'inputs';
			continue;
		}
		if (trimmed === '## Conditions') {
			mode = 'conditions';
			continue;
		}
		if (trimmed === '## Work') {
			mode = 'work';
			continue;
		}
		if (trimmed.startsWith('## ')) {
			mode = 'top';
			continue;
		}
		if (mode === 'work' && /^#{3,}\s/.test(trimmed)) {
			const depth = trimmed.match(/^#+/)![0].length;
			const itemTitle = trimmed.slice(depth).trim();
			const parent = parents[Math.min(depth - 4, parents.length - 1)];
			const item: WorkflowWorkItem = {
				id: slug(itemTitle),
				parentId: parent?.id ?? '',
				title: itemTitle,
				kind: '',
				owner: '',
				repeat: '',
				when: '',
				depends: '',
				creates: '',
				existing: '',
			};
			items.push(item);
			current = item;
			parents = [...parents.slice(0, depth - 3), item];
			continue;
		}
		if (mode === 'work' && current && /^([A-Za-z]+):(.*)$/.test(trimmed)) {
			const match = /^([A-Za-z]+):(.*)$/.exec(trimmed)!;
			const key = match[1]!;
			const value = match[2]!.trim();
			if (!FIELD_KEYS.has(key) || !value) continue;
			if (key === 'kind') current.kind = value;
			else if (key === 'owner') current.owner = value;
			else if (key === 'when') current.when = value;
			else if (key === 'repeat') current.repeat = value;
			else if (key === 'depends') current.depends = value;
			else if (key === 'new') current.creates = value;
			else if (key === 'existing') current.existing = value;
			continue;
		}
		if (mode === 'inputs' || mode === 'conditions') {
			const input = parseInputLine(trimmed);
			if (input) (mode === 'inputs' ? inputs : conditions).push(input);
			continue;
		}
		if (mode === 'top') {
			const objectMatch = /^object:\s*(.*)$/.exec(trimmed);
			if (objectMatch) {
				objectType = objectMatch[1]!.trim();
				continue;
			}
			if (trimmed) descriptionLines.push(trimmed);
		}
	}
	return { title, description: descriptionLines.join(' '), objectType, inputs, conditions, items };
}

/**
 * An input toggles its input off when the supplied value is explicitly
 * negative; any absent or other value keeps the input on.
 */
export function isInputOff(value: string | undefined): boolean {
	if (value === undefined) return false;
	const normalized = value.trim().toLowerCase();
	return normalized === 'false' || normalized === 'no' || normalized === '0' || normalized === 'off';
}

/**
 * A work item is included when it is not gated `when: in <input>` on an
 * input that has been toggled off.
 */
export function isItemIncluded(item: WorkflowWorkItem, inputs: Record<string, string>): boolean {
	const match = /^in\s+(.+)$/.exec(item.when.trim());
	if (!match) return true;
	return !isInputOff(inputs[match[1]!.trim()]);
}
