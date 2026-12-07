import type { Proposal } from './types';

/**
 * Scripted stand-in for the agent backend (spec §7.3). It never calls an LLM:
 * each skill plays back canned steps, then one canned Proposal. Only an
 * accepted proposal changes data — the agent itself only returns proposals.
 * A future streaming RPC can replace this module without touching callers.
 */

export type AgentSkill =
	| 'draft_section'
	| 'draft_handover_note'
	| 'suggest_row_content'
	| 'propose_company_data'
	| 'propose_estimate_quantities'
	| 'detect_findings'
	| 'compile_requisition';

export type AgentRunEvent = { type: 'step'; label: string } | { type: 'proposal'; proposal: Proposal };

export type AgentService = {
	run(skill: AgentSkill, input: Record<string, unknown>): AsyncIterable<AgentRunEvent>;
};

const SKILL_STEPS: Record<AgentSkill, string[]> = {
	draft_section: ['Reading the isolation plan', 'Checking tags against the register', 'Drafting the section text'],
	draft_handover_note: ['Reading the document state', 'Collecting open questions', 'Drafting the handover note'],
	suggest_row_content: ['Reading the selected rows', 'Checking the norm library', 'Proposing cell values'],
	propose_company_data: ['Reading the import workbook', 'Mapping terms to kinds', 'Cleaning the norm library'],
	propose_estimate_quantities: ['Reading the estimate lines', 'Looking up norms', 'Proposing quantities'],
	detect_findings: ['Scanning handovers', 'Checking the tag register', 'Checking status mappings'],
	compile_requisition: ['Reading the package sections', 'Collecting discipline input', 'Filling the sections'],
};

function proposalFor(skill: AgentSkill, input: Record<string, unknown>): Proposal {
	switch (skill) {
		case 'draft_section': {
			const docId = typeof input.docId === 'string' ? input.docId : 'DOC-0042';
			const sectionId = typeof input.sectionId === 'string' ? input.sectionId : 'purpose';
			return {
				id: `prop-draft-${sectionId}`,
				createdBy: 'agent',
				summary: `Draft text for section ${sectionId} in ${docId}`,
				changes: [
					{
						op: 'update',
						objectType: 'document-section',
						objectId: docId,
						patch: {
							sectionId,
							text: 'The purpose of this procedure is to shut down and isolate the module M2 topside systems ahead of the planned maintenance window. It covers process, piping, instrumentation and electrical isolations inside the module M2 battery limits, and the verification each isolation point requires before work starts.',
						},
					},
				],
				state: 'pending',
			};
		}
		case 'draft_handover_note': {
			const docId = typeof input.docId === 'string' ? input.docId : 'DOC-0042';
			return {
				id: 'prop-handover-note',
				createdBy: 'agent',
				summary: `Handover note for ${docId}`,
				changes: [
					{
						op: 'update',
						objectType: 'document',
						objectId: docId,
						patch: {
							note: 'The isolation plan for module M2 is ready for your review. One open decision remains on the spade at F-12, and the shutdown window still needs confirmation.',
						},
					},
				],
				state: 'pending',
			};
		}
		case 'suggest_row_content': {
			const docId = typeof input.docId === 'string' ? input.docId : 'DOC-0060';
			const rowIds = Array.isArray(input.rowIds) ? (input.rowIds as string[]) : ['r6'];
			return {
				id: 'prop-rows',
				createdBy: 'agent',
				summary: `Cell proposals for ${rowIds.length} rows in ${docId}`,
				changes: rowIds.map((rowId) => ({
					op: 'update' as const,
					objectType: 'worksheet-row',
					objectId: docId,
					patch: { rowId, cells: { owner: 'process', safeguard: 'Verify trip setpoint' } },
				})),
				state: 'pending',
			};
		}
		case 'propose_company_data': {
			return {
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
		}
		case 'propose_estimate_quantities': {
			const estimateId = typeof input.estimateId === 'string' ? input.estimateId : 'est-1';
			return {
				id: 'prop-estimate',
				createdBy: 'agent',
				summary: `Quantities for ${estimateId}`,
				changes: [
					{
						op: 'update',
						objectType: 'estimate-line',
						objectId: estimateId,
						patch: {
							activity: 'Survey, offshore',
							quantity: 6,
							source: 'Shutdown window is 8 days, two surveyors offshore',
						},
					},
				],
				state: 'pending',
			};
		}
		case 'detect_findings': {
			const projectId = typeof input.projectId === 'string' ? input.projectId : 'proj-alfa';
			return {
				id: 'prop-findings',
				createdBy: 'agent',
				summary: `Three findings for ${projectId}`,
				changes: [
					{ op: 'create', objectType: 'finding', patch: { title: 'Hold point is 3 days late', projectId } },
					{ op: 'create', objectType: 'finding', patch: { title: 'Orphan tag without datasheet', projectId } },
					{ op: 'create', objectType: 'finding', patch: { title: 'Status term not mapped to a kind', projectId } },
				],
				state: 'pending',
			};
		}
		case 'compile_requisition': {
			const packageId = typeof input.packageDocId === 'string' ? input.packageDocId : 'DOC-0071';
			return {
				id: 'prop-requisition',
				createdBy: 'agent',
				summary: `Filled sections for ${packageId}`,
				changes: [
					{
						op: 'update',
						objectType: 'document-section',
						objectId: packageId,
						patch: {
							sectionId: 'instrumentation',
							text: 'Pump P-301 is controlled from the local panel during commissioning and from the control system in normal operation. Discharge pressure PT-301 and bearing temperature TT-302 trip the pump on high-high values. Suction level LT-310 holds the start permissive. All instrument cables land on junction box JB-510 with loop checks witnessed before first fill.',
						},
					},
					{
						op: 'update',
						objectType: 'document-section',
						objectId: packageId,
						patch: {
							sectionId: 'electrical',
							text: 'The 400 kW motor for P-301 is fed from feeder F-7 at MCC-2 through cable C-502. Normal start is across-the-line with soft-start provision for the spare pump P-302. Motor protection is by current relay 20-E-201 set to the nameplate full-load current. Lockout points are shown on the MCC-2 single-line diagram revision C.',
						},
					},
					{
						op: 'update',
						objectType: 'document-section',
						objectId: packageId,
						patch: {
							sectionId: 'safety',
							text: 'The new pump location sits in a Zone 2 area per DOC-0007 section 5.1. Fire and gas detectors F-410 and G-411 cover the pump bay and report to the fire and gas panel. The relief path discharges to the closed drain header, and the emergency stop for P-301 is mounted at the local panel and in the control room. Area classification drawing M2-AREA-01 is issued for construction.',
						},
					},
				],
				state: 'pending',
			};
		}
	}
}

export function createAgentService(options?: { delayMs?: number }): AgentService {
	const delayMs = options?.delayMs ?? 500;
	const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
	return {
		async *run(skill: AgentSkill, input: Record<string, unknown>): AsyncIterable<AgentRunEvent> {
			for (const label of SKILL_STEPS[skill]) {
				if (delayMs > 0) await sleep(delayMs);
				yield { type: 'step', label };
			}
			if (delayMs > 0) await sleep(delayMs);
			yield { type: 'proposal', proposal: proposalFor(skill, input) };
		},
	};
}
