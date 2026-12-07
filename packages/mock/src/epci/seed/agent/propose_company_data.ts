import type { Proposal } from '../../types';

/**
 * Canned `propose_company_data` result (agent skill, spec 7.3). One file per
 * skill in `seed/agent/`; this one covers the vocab / norm / workflows
 * families, mirroring the scripted agent in
 * `packages/client/src/epci/agent.ts`. Accepted changes are applied through
 * the data service audit trail like normal writes.
 */
export const PROPOSE_COMPANY_DATA_PROPOSAL: Proposal = {
	id: 'prop-company-data',
	createdBy: 'agent',
	summary: 'Mapped vocabularies, cleaned norm library and two workflows',
	changes: [
		{
			op: 'update',
			objectType: 'vocabulary',
			patch: { term: 'Pr. Calculation report', kind: 'per_deliverable' },
		},
		{ op: 'update', objectType: 'norm-library', patch: { action: 'dedupe', count: 3 } },
		{ op: 'create', objectType: 'workflow', patch: { name: 'Offshore topside modification (brownfield)' } },
	],
	state: 'pending',
};
