import type { WorkflowStep } from '@epci/client';
import { chromeHeaderDynamicObjectNode, type EdgeData, type NodeData } from '@keska/canvas';

const NODE_WIDTH = 228;
const NODE_HEIGHT = 88;
const GAP_X = 72;
const GAP_Y = 28;
const HEADER = '#8fa3b3';

type Item = {
	title: string;
	kind: string;
	repeat: string;
	includeWhen: string;
	dependsOn: string;
	children: Item[];
};

type Placed = { id: string; item: Item; x: number; y: number };

/** Read-only canvas graph for a workflow, laid out the same way as the platform flow. */
export function layoutWorkflow(steps: WorkflowStep[]): { nodes: NodeData[]; edges: EdgeData[] } {
	const { placed } = place(tree(steps), 0, 0, []);
	const byTitle = new Map<string, string>();
	for (const row of placed) {
		if (!byTitle.has(row.item.title)) byTitle.set(row.item.title, row.id);
	}

	const nodes: NodeData[] = placed.map((row) =>
		chromeHeaderDynamicObjectNode({
			id: row.id,
			position: { x: row.x, y: row.y },
			headerTitle: row.item.kind || 'Item',
			metaLine: row.item.title,
			footerLine: row.item.repeat && row.item.repeat !== 'No repeat' ? `× ${row.item.repeat}` : undefined,
			headerBackground: HEADER,
		}),
	);
	const edges: EdgeData[] = [];
	for (const row of placed) {
		const parentId = row.id.includes('.') ? row.id.slice(0, row.id.lastIndexOf('.')) : '';
		if (parentId) {
			edges.push({ id: `child-${row.id}`, source: parentId, target: row.id, type: 'bezier', labelOpacity: 1 });
		}
		for (const title of row.item.dependsOn
			.split(',')
			.map((part) => part.trim())
			.filter((part) => part && part !== 'None')) {
			const source = byTitle.get(title);
			if (!source || source === row.id) continue;
			edges.push({
				id: `depends-${source}-${row.id}`,
				source,
				target: row.id,
				type: 'bezier',
				strokeDasharray: '6 4',
				label: 'depends',
				labelOpacity: 1,
			});
		}
	}
	return { nodes, edges };
}

function tree(steps: WorkflowStep[]): Item[] {
	const items = new Map<string, Item>();
	for (const step of steps) {
		items.set(step.id, {
			title: step.title,
			kind: step.type,
			repeat: step.repeatForEach,
			includeWhen: step.includeWhen,
			dependsOn: step.deps,
			children: [],
		});
	}
	const roots: Item[] = [];
	for (const step of steps) {
		const item = items.get(step.id);
		if (!item) continue;
		const parent = step.parentId ? items.get(step.parentId) : undefined;
		if (parent) parent.children.push(item);
		else roots.push(item);
	}
	return roots;
}

function place(items: Item[], depth: number, top: number, prefix: number[]): { placed: Placed[]; bottom: number } {
	let y = top;
	const placed: Placed[] = [];
	items.forEach((item, index) => {
		const path = [...prefix, index];
		const id = path.join('.');
		const x = depth * (NODE_WIDTH + GAP_X);
		if (item.children.length === 0) {
			placed.push({ id, item, x, y });
			y += NODE_HEIGHT + GAP_Y;
			return;
		}
		const children = place(item.children, depth + 1, y, path);
		const first = children.placed[0];
		const last = children.placed[children.placed.length - 1];
		const mid = first && last ? (first.y + last.y) / 2 : y;
		placed.push({ id, item, x, y: mid }, ...children.placed);
		y = Math.max(children.bottom, mid + NODE_HEIGHT + GAP_Y);
	});
	return { placed, bottom: y };
}
