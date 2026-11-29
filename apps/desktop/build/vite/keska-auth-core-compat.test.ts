import { describe, expect, it } from 'vitest';
import { rewriteAuthCoreCallouts, swallowAbortedAuthScreenTransitions } from './keska-auth-core-compat';

describe('keska-auth-core-compat', () => {
	it('maps destructive callouts to danger', () => {
		expect(rewriteAuthCoreCallouts('variant: "destructive"')).toBe('variant: "danger"');
	});

	it('swallows aborted view transition promises in authScreenShell', () => {
		const input = `start.call(document, () => {
                flushSync(commit);
            });
            return;`;
		expect(swallowAbortedAuthScreenTransitions(input)).toContain('void __vt?.finished?.catch');
	});
});
