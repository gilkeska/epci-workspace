import Bold from '@tiptap/extension-bold';
import Document from '@tiptap/extension-document';
import Italic from '@tiptap/extension-italic';
import Paragraph from '@tiptap/extension-paragraph';
import Placeholder from '@tiptap/extension-placeholder';
import Text from '@tiptap/extension-text';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef } from 'react';
import type { OrmenDocument } from '../../engine/types';
import { htmlToMd, mdToHtml } from './proseCodec';
import { TokenChip } from './tokenChipExtension';

export type ProseFieldProps = {
	blockId: string;
	field?: string;
	markdown: string;
	doc: OrmenDocument;
	readOnly?: boolean;
	placeholder?: string;
	className?: string;
	onType: (markdown: string, expect: string) => void;
	registerFocus?: (blockId: string, field: string, focused: boolean) => void;
};

export function ProseField({
	blockId,
	field = 'markdown',
	markdown,
	doc,
	readOnly = false,
	placeholder,
	className,
	onType,
	registerFocus,
}: ProseFieldProps) {
	const expectRef = useRef(markdown);
	expectRef.current = markdown;
	const lastEmitted = useRef(markdown);

	const editor = useEditor({
		extensions: [
			Document,
			Paragraph,
			Text,
			Bold,
			Italic,
			TokenChip,
			Placeholder.configure({ placeholder: placeholder ?? 'Write here…' }),
		],
		editable: !readOnly,
		content: mdToHtml(markdown, doc),
		onUpdate: ({ editor: ed }) => {
			const html = ed.getHTML();
			const root = document.createElement('div');
			root.innerHTML = html;
			const next = htmlToMd(root);
			if (next === lastEmitted.current) return;
			lastEmitted.current = next;
			onType(next, expectRef.current);
			expectRef.current = next;
		},
		onFocus: () => registerFocus?.(blockId, field, true),
		onBlur: () => registerFocus?.(blockId, field, false),
	});

	useEffect(() => {
		if (!editor || editor.isFocused) return;
		if (markdown === lastEmitted.current) return;
		lastEmitted.current = markdown;
		expectRef.current = markdown;
		editor.commands.setContent(mdToHtml(markdown, doc), { emitUpdate: false });
	}, [doc, editor, markdown]);

	if (!editor) return null;

	return (
		<EditorContent
			editor={editor}
			className={className ?? 'epci-prose-field'}
			data-b={blockId}
			data-f={field}
		/>
	);
}