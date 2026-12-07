import { describe, expect, it } from 'vitest';
import { createEpciDataService } from './dataService';

const instant = { sleep: async () => undefined, now: () => '2026-12-05T12:00:00.000Z', random: () => 0 };

describe('epci comments', () => {
	it('adds a comment and a reply under the acting user', async () => {
		const api = createEpciDataService(instant);
		const docs = await api.listDocuments();
		const docId = docs[0]!.id;
		const comment = await api.addComment(docId, { blockId: 'b1', from: 0, to: 5 }, 'Fix this');
		expect(comment).toMatchObject({ documentId: docId, authorId: 'u-ola', body: 'Fix this', resolved: false });
		expect(comment.anchor).toMatchObject({ blockId: 'b1', from: 0, to: 5 });
		expect(comment.replies).toEqual([]);

		const audit = await api.listAudit(comment.id);
		expect(audit.map((entry) => entry.action)).toEqual(['add_comment']);
		expect(audit[0]?.byId).toBe('u-ola');

		const replied = await api.replyComment(comment.id, 'On it');
		expect(replied.replies).toHaveLength(1);
		expect(replied.replies[0]).toMatchObject({ authorId: 'u-ola', body: 'On it' });
		expect(await api.listComments(docId)).toHaveLength(1);
	});

	it('toggles resolved and excludes resolved from the open list', async () => {
		const api = createEpciDataService(instant);
		const docId = (await api.listDocuments())[0]!.id;
		const comment = await api.addComment(docId, { blockId: 'b2', cell: { rowId: 'r1', colId: 'c1' } }, 'Cell note');
		expect(comment.anchor.cell).toMatchObject({ rowId: 'r1', colId: 'c1' });

		const resolved = await api.resolveComment(comment.id);
		expect(resolved.resolved).toBe(true);
		expect(await api.listComments(docId)).toEqual([]);
		expect(await api.listComments(docId, { includeResolved: true })).toHaveLength(1);

		const reopened = await api.resolveComment(comment.id);
		expect(reopened.resolved).toBe(false);
		expect(await api.listComments(docId)).toHaveLength(1);
	});

	it('rejects empty bodies and missing comments', async () => {
		const api = createEpciDataService(instant);
		const docId = (await api.listDocuments())[0]!.id;
		await expect(api.addComment(docId, { blockId: 'b1' }, '  ')).rejects.toMatchObject({ code: 'invalid' });
		await expect(api.replyComment('comment-nope', 'hi')).rejects.toMatchObject({ code: 'not_found' });
		await expect(api.resolveComment('comment-nope')).rejects.toMatchObject({ code: 'not_found' });
	});
});

describe('epci suggestions', () => {
	it('accepts a suggestion with an audit entry under the acting user', async () => {
		const api = createEpciDataService(instant);
		const docId = (await api.listDocuments())[0]!.id;
		const suggestion = await api.addSuggestion({
			documentId: docId,
			anchor: { blockId: 'b1' },
			authorId: 'u-ola',
			kind: 'replace',
			text: 'old',
			replacement: 'new',
		});
		expect(suggestion.state).toBe('pending');

		const decided = await api.decideSuggestion(suggestion.id, 'accept');
		expect(decided.state).toBe('accepted');
		const audit = await api.listAudit(suggestion.id);
		expect(audit.map((entry) => entry.action)).toContain('accept_suggestion');
		expect(audit.find((entry) => entry.action === 'accept_suggestion')?.byId).toBe('u-ola');

		await expect(api.decideSuggestion(suggestion.id, 'reject')).rejects.toMatchObject({ code: 'invalid' });
	});

	it('rejects a suggestion with an audit entry', async () => {
		const api = createEpciDataService(instant);
		const docId = (await api.listDocuments())[0]!.id;
		const suggestion = await api.addSuggestion({
			documentId: docId,
			anchor: { blockId: 'b1' },
			authorId: 'u-tor',
			byAgent: true,
			kind: 'insert',
			text: 'hello',
		});
		const decided = await api.decideSuggestion(suggestion.id, 'reject');
		expect(decided.state).toBe('rejected');
		const audit = await api.listAudit(suggestion.id);
		expect(audit.map((entry) => entry.action)).toContain('reject_suggestion');
	});

	it('decides all suggestions for a document, optionally filtered by author', async () => {
		const api = createEpciDataService(instant);
		const docId = (await api.listDocuments())[0]!.id;
		await api.addSuggestion({ documentId: docId, anchor: { blockId: 'a' }, authorId: 'u-ola', kind: 'delete' });
		await api.addSuggestion({ documentId: docId, anchor: { blockId: 'b' }, authorId: 'u-tor', kind: 'delete' });
		await api.addSuggestion({ documentId: docId, anchor: { blockId: 'c' }, authorId: 'u-tor', kind: 'delete' });

		const decided = await api.decideAllSuggestions(docId, 'reject', 'u-tor');
		expect(decided).toHaveLength(2);
		expect(decided.every((item) => item.authorId === 'u-tor')).toBe(true);
		expect(decided.every((item) => item.state === 'rejected')).toBe(true);

		const remaining = await api.listSuggestions(docId);
		expect(remaining.filter((item) => item.state === 'pending')).toHaveLength(1);
		expect(remaining.find((item) => item.state === 'pending')?.authorId).toBe('u-ola');

		const all = await api.decideAllSuggestions(docId, 'accept');
		expect(all).toHaveLength(1);
		expect(all[0]?.state).toBe('accepted');
		await expect(api.decideSuggestion('suggestion-nope', 'accept')).rejects.toMatchObject({ code: 'not_found' });
	});
});
