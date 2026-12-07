export const DEMO_PEOPLE: Record<string, { n: string; initials: string }> = {
	ola: { n: 'Ola', initials: 'ON' },
	kari: { n: 'Kari', initials: 'KH' },
	jonas: { n: 'Jonas', initials: 'JP' },
	per: { n: 'Per', initials: 'PL' },
	mina: { n: 'Mina', initials: 'MS' },
};

export const STATUS_LABELS: Record<string, string> = {
	draft: 'Draft',
	review: 'In review',
	approved: 'Approved',
	issued: 'Issued',
	'st-draft': 'Draft',
};

export const DEMO_REF_OBJECTS: Record<string, { label: string; info?: string }> = {
	'document:DOC-0007': { label: 'DOC-0007', info: 'Design basis, issued' },
	'document:DOC-0033': { label: 'DOC-0033', info: 'P&ID node 3, issued' },
};

export function personName(id: string | null | undefined) {
	if (!id) return null;
	return DEMO_PEOPLE[id]?.n ?? id;
}