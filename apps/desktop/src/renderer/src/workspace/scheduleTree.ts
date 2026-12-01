import type { PlanNode } from '@epci/client';

/** Rows in tree order. A node whose parent is outside this set is a root, so a phase plan still shows that phase. */
export function flatten(nodes: PlanNode[], open: Set<string>, milestoneOnly: boolean) {
	const byId = new Map(nodes.map((node) => [node.id, node]));
	const children = new Map<string, PlanNode[]>();
	for (const node of nodes) {
		const parentKey = node.parentId && byId.has(node.parentId) ? node.parentId : '';
		const list = children.get(parentKey) ?? [];
		list.push(node);
		children.set(parentKey, list);
	}
	const keep = new Set<string>();
	if (milestoneOnly) {
		for (const node of nodes) {
			if (node.kind !== 'milestone') continue;
			let current: PlanNode | undefined = node;
			while (current) {
				keep.add(current.id);
				current = current.parentId ? byId.get(current.parentId) : undefined;
			}
		}
	}
	const rows: { node: PlanNode; depth: number; hasChildren: boolean }[] = [];
	const walk = (parentId: string, depth: number) => {
		for (const node of children.get(parentId) ?? []) {
			const kids = children.get(node.id) ?? [];
			if (milestoneOnly && !keep.has(node.id)) continue;
			rows.push({ node, depth, hasChildren: kids.length > 0 });
			if (kids.length > 0 && open.has(node.id)) walk(node.id, depth + 1);
		}
	};
	walk('', 0);
	return rows;
}
