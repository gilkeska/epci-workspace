import { describe, expect, it } from 'vitest';
import { type AgentRunEvent, createAgentService } from './agent';

const SKILLS = [
	'draft_section',
	'draft_handover_note',
	'suggest_row_content',
	'propose_company_data',
	'propose_estimate_quantities',
	'detect_findings',
	'compile_requisition',
] as const;

describe('agentService', () => {
	it('plays back steps then one proposal per skill without waiting', async () => {
		const agent = createAgentService({ delayMs: 0 });
		for (const skill of SKILLS) {
			const events: AgentRunEvent[] = [];
			for await (const event of agent.run(skill, {})) events.push(event);
			expect(events.length).toBeGreaterThanOrEqual(4);
			expect(events.slice(0, -1).every((event) => event.type === 'step')).toBe(true);
			const last = events[events.length - 1]!;
			if (last.type !== 'proposal') throw new Error(`expected a proposal for ${skill}`);
			expect(last.proposal.createdBy).toBe('agent');
			expect(last.proposal.changes.length).toBeGreaterThan(0);
			expect(last.proposal.state).toBe('pending');
		}
	});

	it('drafts section text for the requested document and section', async () => {
		const agent = createAgentService({ delayMs: 0 });
		const events: AgentRunEvent[] = [];
		for await (const event of agent.run('draft_section', { docId: 'DOC-0042', sectionId: 'purpose' }))
			events.push(event);
		const last = events[events.length - 1]!;
		if (last.type !== 'proposal') throw new Error('expected a proposal');
		expect(last.proposal.changes[0]).toMatchObject({
			op: 'update',
			objectType: 'document-section',
			objectId: 'DOC-0042',
		});
		const patch = last.proposal.changes[0]!.patch as { sectionId: string; text: string };
		expect(patch.sectionId).toBe('purpose');
		expect(patch.text.length).toBeGreaterThan(50);
	});
});
