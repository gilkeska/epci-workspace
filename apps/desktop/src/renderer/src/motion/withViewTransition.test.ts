import { describe, expect, it } from 'vitest';
import { withViewTransition } from './withViewTransition';

describe('withViewTransition', () => {
	it('commits immediately when the browser has no view transitions', () => {
		let ran = false;
		withViewTransition(() => {
			ran = true;
		});
		expect(ran).toBe(true);
	});

	it('commits inside the transition snapshot', () => {
		const order: string[] = [];
		document.startViewTransition = (update) => {
			order.push('start');
			update();
			order.push('end');
			return {} as ViewTransition;
		};
		withViewTransition(() => order.push('commit'));
		expect(order).toEqual(['start', 'commit', 'end']);
		Reflect.deleteProperty(document, 'startViewTransition');
	});
});
