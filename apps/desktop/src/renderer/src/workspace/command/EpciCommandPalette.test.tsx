import type { Anchor } from '@epci/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { workspaceClient } from '../workspaceClient';
import { CommandPaletteHost } from './EpciCommandPalette';

const documents = [
	{
		id: 'DOC-0042',
		projectId: 'proj-alfa',
		typeId: 'design-basis',
		title: 'Blind list',
		revision: 'A',
		statusId: 'st-draft',
		ownerId: 'u-ola',
	},
];

function Host(props: {
	onOpenDocument?: (documentId: string, anchor?: Anchor) => void;
	onSelectScreen?: (navId: string) => void;
	onNotice?: (message: string) => void;
}) {
	const client = workspaceClient({
		listEpciDocuments: vi.fn(async () => documents),
		listEpciUsers: vi.fn(async () => [{ id: 'u-ola', name: 'Ola Berg', roleId: 'role-em' }]),
		listTags: vi.fn(async () => []),
		listMyWork: vi.fn(async () => []),
	});
	return (
		<>
			<button type="button">opener</button>
			<CommandPaletteHost
				client={client}
				documents={documents}
				screens={[{ id: 'global-my-work', title: 'My Work' }]}
				onOpenDocument={props.onOpenDocument ?? vi.fn()}
				onSelectScreen={props.onSelectScreen ?? vi.fn()}
				onNotice={props.onNotice ?? vi.fn()}
			/>
		</>
	);
}

function openPalette() {
	fireEvent.keyDown(window, { key: 'k', metaKey: true });
}

describe('CommandPaletteHost', () => {
	it('opens on Cmd+K and filters as you type', async () => {
		render(<Host />);
		openPalette();
		const input = await screen.findByRole('textbox');
		fireEvent.change(input, { target: { value: 'blind' } });
		expect(await screen.findByRole('option', { name: /Blind list/i })).not.toBeNull();
		expect(screen.queryByRole('option', { name: /Ola Berg/i })).toBeNull();
	});

	it('Enter selects the first result', async () => {
		const onSelectScreen = vi.fn();
		render(<Host onSelectScreen={onSelectScreen} />);
		openPalette();
		fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'my work' } });
		fireEvent.keyDown(await screen.findByRole('textbox'), { key: 'Enter' });
		expect(onSelectScreen).toHaveBeenCalledWith('global-my-work');
	});

	it('Escape closes and focus returns to the opener', async () => {
		render(<Host />);
		const opener = screen.getByRole('button', { name: 'opener' });
		opener.focus();
		expect(document.activeElement).toBe(opener);
		openPalette();
		const input = await screen.findByRole('textbox');
		await waitFor(() => expect(document.activeElement).toBe(input));
		fireEvent.keyDown(input, { key: 'Escape' });
		await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
		expect(document.activeElement).toBe(opener);
	});

	it('selecting a person names the way past instead of failing', async () => {
		const onNotice = vi.fn();
		render(<Host onNotice={onNotice} />);
		openPalette();
		const input = await screen.findByRole('textbox');
		fireEvent.change(input, { target: { value: 'Ola' } });
		fireEvent.keyDown(input, { key: 'Enter' });
		expect(onNotice).toHaveBeenCalledWith(expect.stringContaining('My Work'));
	});
});
