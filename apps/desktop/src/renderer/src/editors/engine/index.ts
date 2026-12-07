export * from './types';
export { OpError, CONFIG, validateDoc, setRefs, resolveRef, sections, sectionEnd, lastId, hasContent, mdToPlain } from './schema';
export { createStore, applyOps, applyCoalesced, undoOps, redoOps, undoOps as undo, redoOps as redo, isLocked } from './ops';
export {
	proposeOps,
	curText,
	hunksOf,
	applyHunks,
	sgList,
	sgOpen,
	decideSuggestion,
	decideAll,
} from './proposals';
export { mdExpand, toMarkdown, lintDocument } from './projections';
export type { LintRule, MarkdownViewOptions } from './projections';