import { describe, expect, it } from 'vitest';
import { rememberOpenAnchor, takeOpenAnchor } from './openAnchor';

describe('openAnchor', () => {
	it('hands the anchor to the next take for that document', () => {
		rememberOpenAnchor('DOC-0042', { blockId: 'sec-1' });
		expect(takeOpenAnchor('DOC-0042')).toEqual({ blockId: 'sec-1' });
		expect(takeOpenAnchor('DOC-0042')).toBeUndefined();
	});

	it('misses other documents', () => {
		rememberOpenAnchor('DOC-0042', { blockId: 'sec-1' });
		expect(takeOpenAnchor('DOC-9999')).toBeUndefined();
	});
});
