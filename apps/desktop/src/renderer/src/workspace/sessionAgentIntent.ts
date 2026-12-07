/** Canvas agent command issued from chat (spec 6.1 / 14.E). */
export type SessionCanvasAgentCommand = {
	token: number;
	docId: string;
	sectionId: string;
};

export type SessionAgentIntent =
	| { kind: 'draft_section'; docId: string; sectionId: string; assistantBody: string }
	| { kind: 'open_document'; docId: string; assistantBody: string }
	| { kind: 'info'; assistantBody: string };

const DOC_ID_RE = /\bDOC-\d{4}\b/i;

function resolveDocId(message: string, activeDocumentId: string | null, linkedIds: string[]): string {
	const fromMessage = message.match(DOC_ID_RE)?.[0]?.toUpperCase();
	if (fromMessage) return fromMessage;
	if (activeDocumentId?.startsWith('DOC-')) return activeDocumentId;
	const linked = linkedIds.find((id) => id.startsWith('DOC-'));
	return linked ?? 'DOC-0042';
}

/**
 * Match chat text to a scripted agent path. When draft_section matches, the
 * renderer streams a suggestion on the canvas — never a prose-only reply.
 */
export function parseSessionAgentIntent(
	message: string,
	opts: {
		activeDocumentId: string | null;
		linkedDocumentIds: string[];
	},
): SessionAgentIntent | null {
	const trimmed = message.trim();
	if (!trimmed) return null;
	const lower = trimmed.toLowerCase();

	if (/\bpurpose\b/.test(lower) && (/\bdraft\b/.test(lower) || /\bwrite\b/.test(lower) || /\bfill\b/.test(lower))) {
		const docId = resolveDocId(trimmed, opts.activeDocumentId, opts.linkedDocumentIds);
		return {
			kind: 'draft_section',
			docId,
			sectionId: 'purpose',
			assistantBody:
				'Reading the isolation plan and tag register, then drafting Purpose as a tracked suggestion on the document. Accept or reject on the canvas when the stream finishes.',
		};
	}

	if (/^(draft|fill)\s+(the\s+)?purpose\b/.test(lower)) {
		const docId = resolveDocId(trimmed, opts.activeDocumentId, opts.linkedDocumentIds);
		return {
			kind: 'draft_section',
			docId,
			sectionId: 'purpose',
			assistantBody:
				'Drafting Purpose now. The text appears as a suggestion in the document; the rest stays editable.',
		};
	}

	if (/\bopen\b/.test(lower) && DOC_ID_RE.test(trimmed)) {
		const docId = trimmed.match(DOC_ID_RE)?.[0]?.toUpperCase() ?? 'DOC-0042';
		return {
			kind: 'open_document',
			docId,
			assistantBody: `Opened ${docId} in the document canvas.`,
		};
	}

	if (/\bverif/.test(lower) && /\bisolation\b/.test(lower)) {
		return {
			kind: 'info',
			assistantBody:
				'Two isolation points still have no verifier in the register. I have not filled them in — verification is a person’s sign-off. The crew list suggests Jonas for 20-P-102A and Mina for 20-I-301.',
		};
	}

	if (/\bready\b/.test(lower) || /\bissue\b/.test(lower)) {
		return {
			kind: 'info',
			assistantBody:
				'You can move status whenever you decide. Open the status chip on the document for lint items and Go to links — nothing here blocks issue except outside-company rules.',
		};
	}

	return null;
}

export function toCanvasAgentCommand(intent: SessionAgentIntent & { kind: 'draft_section' }): SessionCanvasAgentCommand {
	return { token: Date.now(), docId: intent.docId, sectionId: intent.sectionId };
}