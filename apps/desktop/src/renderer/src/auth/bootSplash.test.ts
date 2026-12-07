import { render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { BootSplash, syncBootSplash } from './bootSplash';

describe('syncBootSplash', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('removes the boot mark even while a loading node is in the page', () => {
		document.body.innerHTML = '<div id="epci-boot"></div><div id="root"><div role="status">Signing you in</div></div>';
		syncBootSplash();
		expect(document.getElementById('epci-boot')).toBeNull();
	});

	it('removes the boot mark when the page underneath is ready', () => {
		document.body.innerHTML = '<div id="epci-boot"></div><div id="root"><main></main></div>';
		syncBootSplash();
		expect(document.getElementById('epci-boot')).toBeNull();
	});

	it('drops the boot mark in the first committed frame', () => {
		document.body.innerHTML = '<div id="epci-boot"></div><div id="root"></div>';
		const root = document.getElementById('root');
		if (!root) throw new Error('missing root');
		render(createElement(BootSplash), { container: root });
		expect(document.getElementById('epci-boot')).toBeNull();
	});
});
