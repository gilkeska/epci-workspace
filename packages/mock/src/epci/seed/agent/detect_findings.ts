import type { Proposal } from '../../types';
import { SEED_FINDINGS } from '../findings';

/**
 * Canned `detect_findings` result (agent skill, spec 7.3). One file per skill
 * in `seed/agent/`; this one returns the three §9 seed findings as `finding`
 * create changes, mirroring the scripted agent in `packages/client/src/epci/agent.ts`.
 * The findings store itself is seeded from `seed/findings.ts`, not from here —
 * this file is the canned payload the skill plays back.
 */
export const DETECT_FINDINGS_PROPOSAL: Proposal = {
	id: 'prop-findings',
	createdBy: 'agent',
	summary: 'Three findings for proj-alfa',
	changes: SEED_FINDINGS.map((finding) => ({
		op: 'create' as const,
		objectType: 'finding',
		patch: {
			id: finding.id,
			projectId: finding.projectId,
			monitorId: finding.monitorId,
			title: finding.title,
			evidence: finding.evidence,
			objectRefs: finding.objectRefs,
		},
	})),
	state: 'pending',
};
