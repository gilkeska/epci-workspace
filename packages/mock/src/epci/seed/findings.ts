/**
 * Findings seed (spec section 9).
 */

import type { Finding } from '../../../../client/src/epci/types';

const projectId = 'proj-alfa';

export const SEED_FINDINGS: Finding[] = [
	{
		id: 'finding-1',
		projectId,
		monitorId: 'late-hold-point',
		title:
			'Hold point c10 (pressure test witnessed) sits after the installation steps it gates; move it before spool SP-201 is torqued.',
		evidence: [
			'Hold point c10 (pressure test witnessed) sits after the installation steps it gates; move it before spool SP-201 is torqued.',
		],
		objectRefs: ['DOC-0051'],
		state: 'open',
	},
	{
		id: 'finding-2',
		projectId,
		monitorId: 'orphan-tag',
		title: 'Tag 20-I-301 appears in the isolation table but has no :::ref block — it is invisible to the tag registry.',
		evidence: [
			'Tag 20-I-301 appears in the isolation table but has no :::ref block — it is invisible to the tag registry.',
		],
		objectRefs: ['DOC-0042'],
		state: 'open',
	},
	{
		id: 'finding-3',
		projectId,
		monitorId: 'unmapped-term',
		title:
			'Unmapped term "Pr. Calculation report" (unit family) has no mapped unit yet, so norm lines using it cannot be priced.',
		evidence: [
			'Unmapped term "Pr. Calculation report" (unit family) has no mapped unit yet, so norm lines using it cannot be priced.',
		],
		objectRefs: ['company-v0'],
		state: 'open',
	},
];
