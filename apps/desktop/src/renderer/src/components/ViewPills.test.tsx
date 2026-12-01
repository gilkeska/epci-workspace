import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ViewPills } from './ViewPills';

const many = ['One', 'Two', 'Three', 'Four', 'Five'].map((label) => ({ value: label, label }));

describe('ViewPills', () => {
	it('shows every choice when there are four or fewer', () => {
		render(<ViewPills value="One" onChange={() => undefined} options={many.slice(0, 4)} />);
		expect(screen.getByRole('tab', { name: 'Four' })).toBeTruthy();
		expect(screen.queryByRole('tab', { name: 'More' })).toBeNull();
	});

	it('keeps three choices and puts the rest behind More', () => {
		const onChange = vi.fn();
		render(<ViewPills value="One" onChange={onChange} options={many} />);
		expect(screen.getByRole('tab', { name: 'Three' })).toBeTruthy();
		expect(screen.queryByRole('tab', { name: 'Four' })).toBeNull();
		fireEvent.click(screen.getByRole('tab', { name: 'More' }));
		fireEvent.click(screen.getByRole('option', { name: 'Five' }));
		expect(onChange).toHaveBeenCalledWith('Five');
	});
});
