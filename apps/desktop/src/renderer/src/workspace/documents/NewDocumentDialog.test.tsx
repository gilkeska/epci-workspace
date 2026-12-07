import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { workspaceClient } from '../workspaceClient';
import { NewDocumentDialog, resolveNewDocumentProjectId } from './NewDocumentDialog';

const TYPES = [
	{ id: 'memo', name: 'Memo', editor: 'document' as const },
	{ id: 'checklist', name: 'Checklist', editor: 'checklist' as const },
];

function stubClient() {
	return workspaceClient({
		listEpciDocumentTypes: vi.fn(async () => TYPES),
		createEpciDocument: vi.fn(async (projectId: string, typeId: string, title: string) => ({
			id: 'DOC-0100',
			projectId,
			typeId,
			title,
			revision: 'A',
			statusId: 'st-draft',
			ownerId: 'u-ola',
			markdown: '',
			lint: [],
			reviews: [],
			updatedAt: '',
			updatedBy: 'u-ola',
		})),
	});
}

describe('NewDocumentDialog', () => {
	it('creates a document with the project, first type and title, then reports the created doc', async () => {
		const client = stubClient();
		const onCreated = vi.fn();
		const onOpenChange = vi.fn();
		render(
			<NewDocumentDialog
				open
				client={client}
				projectId="proj-alfa"
				onCreated={onCreated}
				onOpenChange={onOpenChange}
			/>,
		);

		expect(client.listEpciDocumentTypes).toHaveBeenCalledTimes(1);
		expect((screen.getByRole('button', { name: 'Create' }) as HTMLButtonElement).disabled).toBe(true);

		fireEvent.change(screen.getByPlaceholderText('Title'), { target: { value: 'New memo' } });
		await waitFor(() => {
			expect((screen.getByRole('button', { name: 'Create' }) as HTMLButtonElement).disabled).toBe(false);
		});

		fireEvent.click(screen.getByRole('button', { name: 'Create' }));
		await waitFor(() => {
			expect(client.createEpciDocument).toHaveBeenCalledWith('proj-alfa', 'memo', 'New memo');
		});
		expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: 'DOC-0100', title: 'New memo' }));
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it('shows an error when creation fails and keeps the dialog open', async () => {
		const client = stubClient();
		client.createEpciDocument = vi.fn(async () => {
			throw new Error('no quota');
		});
		const onOpenChange = vi.fn();
		render(
			<NewDocumentDialog open client={client} projectId="proj-alfa" onCreated={vi.fn()} onOpenChange={onOpenChange} />,
		);

		fireEvent.change(screen.getByPlaceholderText('Title'), { target: { value: 'New memo' } });
		await waitFor(() => {
			expect((screen.getByRole('button', { name: 'Create' }) as HTMLButtonElement).disabled).toBe(false);
		});
		fireEvent.click(screen.getByRole('button', { name: 'Create' }));
		expect(await screen.findByRole('alert')).toBeTruthy();
		expect(onOpenChange).not.toHaveBeenCalled();
	});
});

describe('resolveNewDocumentProjectId', () => {
	it('reuses the first loaded document project, else the mock seed project', () => {
		expect(resolveNewDocumentProjectId([{ projectId: 'proj-beta' }, { projectId: 'proj-gamma' }])).toBe('proj-beta');
		expect(resolveNewDocumentProjectId([])).toBe('proj-alfa');
	});
});
