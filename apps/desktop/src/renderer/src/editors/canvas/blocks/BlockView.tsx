import { Button, Icon } from '@keska/ui';
import type { DocBlock, DocStore } from '../../engine';
import { PersonAssignMenu } from '../PersonAssignMenu';
import { CommentAnchoredProse } from '../comments/CommentAnchoredProse';
import { ProseWithSuggestions } from '../prose/ProseWithSuggestions';
import type { DocumentShell } from '../useDocumentShell';
import { isTableBlock, TableBlockView } from './TableBlockView';
import type { CommentThread } from '../../engine/types';
import { sgList } from '../../engine';

type Props = {
	store: DocStore;
	block: DocBlock;
	shell: DocumentShell;
	comments: CommentThread[];
	onOpenComment: (id: string, anchor: HTMLElement) => void;
	onSuggestionClick: (id: string, anchor: HTMLElement) => void;
};

function StaleBars({
	store,
	blockId,
	shell,
}: {
	store: DocStore;
	blockId: string;
	shell: DocumentShell;
}) {
	const stale = sgList(store).filter((s) => s.kind === 'stale' && s.op.id === blockId);
	if (!stale.length) return null;
	return (
		<>
			{stale.map((s) => (
				<div key={s.id} className="epci-stalebar">
					<Icon name="AlertTriangle" size={14} aria-hidden />
					<span className="flex-1">
						The agent&apos;s suggestion is out of date: this text changed after it was written.
					</span>
					<Button type="button" size="sm" onClick={() => shell.acceptSuggestion(s.id, { force: true })}>
						Apply anyway
					</Button>
					<Button type="button" size="sm" variant="ghost" onClick={() => shell.rejectSuggestion(s.id)}>
						Discard
					</Button>
				</div>
			))}
		</>
	);
}

export function BlockView({ store, block, shell, comments, onOpenComment, onSuggestionClick }: Props) {
	const { readOnly, typeEdit, run, registerFocus } = shell;

	const prose = (blockId: string, markdown: string, placeholder?: string) => (
		<CommentAnchoredProse blockId={blockId} comments={comments} onOpenComment={onOpenComment}>
			<ProseWithSuggestions
				store={store}
				blockId={blockId}
				markdown={markdown}
				readOnly={readOnly}
				placeholder={placeholder}
				registerFocus={registerFocus}
				onSuggestionClick={onSuggestionClick}
				onType={(md, expect) => typeEdit({ op: 'setText', id: blockId, expect, markdown: md }, `txt:${blockId}:markdown`)}
			/>
		</CommentAnchoredProse>
	);

	if (block.type === 'text') {
		return (
			<div className="epci-blk" data-bk={block.id}>
				{prose(block.id, block.markdown)}
				<StaleBars store={store} blockId={block.id} shell={shell} />
			</div>
		);
	}

	if (block.type === 'note') {
		return (
			<div className="epci-blk" data-bk={block.id}>
				<div className="epci-open-question epci-note">
					<div className="epci-card-head">
						<span className="epci-card-head__lead">
							<Icon name="PenLine" size={12} aria-hidden />
							<span>Note · {block.by ?? 'you'}</span>
						</span>
					</div>
					{prose(block.id, block.markdown)}
				</div>
				<StaleBars store={store} blockId={block.id} shell={shell} />
			</div>
		);
	}

	if (block.type === 'decision' || block.type === 'question') {
		const open = block.state === 'open';
		const label = block.type === 'decision' ? 'Decision' : 'Open question';
		return (
			<div className="epci-blk" data-bk={block.id}>
				<div className={block.type === 'decision' ? 'epci-decision' : 'epci-open-question'} data-state={block.state}>
					<div className="epci-card-head">
						<span className="epci-card-head__lead">
							<Icon name={block.type === 'decision' ? 'AlertCircle' : 'MessageSquare'} size={12} aria-hidden />
							<span>
							{label} ·{' '}
							<button
								type="button"
								className="epci-card-toggle"
								disabled={readOnly}
								onClick={() =>
									run(
										[
											{
												op: 'setAttr',
												id: block.id,
												path: 'state',
												value: open
													? block.type === 'decision'
														? 'decided'
														: 'answered'
													: 'open',
											},
										],
										{ label: 'Change state' },
									)
								}
							>
								{open ? 'Open' : block.type === 'decision' ? 'Decided' : 'Answered'}
							</button>
							·{' '}
							<PersonAssignMenu
								personId={block.ownerId}
								disabled={readOnly}
								emptyLabel="No owner"
								onChange={(next) =>
									run([{ op: 'setAttr', id: block.id, path: 'ownerId', value: next }], {
										label: next ? 'Assign owner' : 'Unassign owner',
									})
								}
							/>
							</span>
						</span>
					</div>
					{prose(block.id, block.markdown)}
				</div>
				<StaleBars store={store} blockId={block.id} shell={shell} />
			</div>
		);
	}

	if (block.type === 'check') {
		return (
			<div className="epci-blk epci-check" data-bk={block.id}>
				<label className="epci-check-row">
					<input
						type="checkbox"
						checked={block.state === 'done'}
						disabled={readOnly}
						onChange={() =>
							run(
								[
									{
										op: 'setAttr',
										id: block.id,
										path: 'state',
										value: block.state === 'done' ? 'open' : 'done',
									},
								],
								{ label: 'Toggle check' },
							)
						}
					/>
					<span className="epci-card-body">{block.markdown || 'Check item'}</span>
					{block.role ? <span className="text-muted-foreground text-xs">{block.role}</span> : null}
				</label>
			</div>
		);
	}

	if (isTableBlock(block)) {
		return (
			<div className="epci-blk" data-bk={block.id}>
				<TableBlockView store={store} block={block} shell={shell} />
			</div>
		);
	}

	if (block.type === 'unknown') {
		return (
			<div className="epci-blk epci-unknown-block" data-bk={block.id}>
				<p className="text-muted-foreground text-sm">Unknown block type (read-only)</p>
				<pre className="text-xs">{JSON.stringify(block, null, 2)}</pre>
			</div>
		);
	}

	return null;
}