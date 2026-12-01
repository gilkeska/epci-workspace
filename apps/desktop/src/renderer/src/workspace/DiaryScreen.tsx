import type { DiaryPost, WorkModuleView } from '@epci/client';
import {
	AttachmentChip,
	Badge,
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Icon,
	Input,
	KeskaPage,
	ScrollAreaWide,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	Textarea,
	UserAvatar,
} from '@keska/ui';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FilterButton } from '../components/FilterButton';
import { formatDiaryDay } from './format';

const VISIBILITIES = ['Internal', 'Project Visible', 'Project Management and Contract Oversight'] as const;

function ofDiary(objects: WorkModuleView['objects']): DiaryPost[] {
	return objects.filter((object): object is DiaryPost => object.type === 'diary-post');
}

function todayIso(): string {
	const date = new Date();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

function PostBody({ text }: { text: string }) {
	const ref = useRef<HTMLDivElement>(null);
	const [expanded, setExpanded] = useState(false);
	const [canToggle, setCanToggle] = useState(false);

	useLayoutEffect(() => {
		if (expanded) return;
		const node = ref.current;
		if (!node) return;
		setCanToggle(node.scrollHeight > node.clientHeight + 1);
	}, [expanded]);

	return (
		<div className="mt-1 text-body text-foreground">
			<div ref={ref} className={expanded ? undefined : 'line-clamp-4'}>
				{text}
			</div>
			{canToggle ? (
				<Button
					type="button"
					variant="link"
					size="small"
					className="mt-1 h-auto px-0"
					onClick={() => setExpanded((value) => !value)}
				>
					{expanded ? 'Show less' : 'Read more'}
				</Button>
			) : null}
		</div>
	);
}

function DiaryPostCard({ post }: { post: DiaryPost }) {
	const fileCount = post.fileName ? 1 : 0;
	return (
		<article className="flex gap-3 border-b border-border-subtle pt-3 pb-4">
			<UserAvatar
				size="sm"
				className="bg-primary-100 text-primary-700"
				user={{ object_id: post.author, display_name: post.author }}
			/>
			<div className="flex min-w-0 flex-1 flex-col">
				<header>
					<div className="flex min-w-0 items-start gap-2">
						<div className="min-w-0 flex-1 text-body text-primary-700">{post.author}</div>
						{post.visibility ? <Badge tone="info" label={post.visibility} /> : null}
					</div>
					<h3 className="m-0 mt-2 text-body-strong text-foreground">{post.title}</h3>
				</header>
				{post.body ? <PostBody text={post.body} /> : null}
				{post.related.length > 0 || post.tags.length > 0 ? (
					<div className="mt-2 flex flex-col gap-1.5">
						{post.related.length > 0 ? (
							<div className="flex flex-wrap gap-1.5">
								{post.related.map((label) => (
									<Badge key={label} variant="outline" tone="neutral" label={label} />
								))}
							</div>
						) : null}
						{post.tags.length > 0 ? (
							<div className="flex flex-wrap gap-1.5">
								{post.tags.map((tag) => (
									<Badge key={tag} variant="outline" tone="neutral" label={tag} />
								))}
							</div>
						) : null}
					</div>
				) : null}
				{post.fileName ? (
					<div className="mt-2">
						<AttachmentChip
							variant="compact"
							filename={post.fileName}
							size={post.fileSizeBytes}
							fileType="application/pdf"
						/>
					</div>
				) : null}
				<div className="mt-2 flex items-center gap-1">
					<Button type="button" variant="ghost" size="small" aria-label={`${post.commentCount} comments`}>
						<Icon aria-hidden name="MessageSquare" size={14} />
						{post.commentCount}
					</Button>
					<Button type="button" variant="ghost" size="small" aria-label={`${fileCount} files`}>
						<Icon aria-hidden name="Paperclip" size={14} />
						{fileCount}
					</Button>
				</div>
			</div>
		</article>
	);
}

export function DiaryScreen({ view }: { view: WorkModuleView }) {
	const loaded = useMemo(() => ofDiary(view.objects), [view.objects]);
	const [drafts, setDrafts] = useState<DiaryPost[]>([]);
	const [selected, setSelected] = useState<Set<string>>(() => new Set());
	const [open, setOpen] = useState(false);
	const [title, setTitle] = useState('');
	const [body, setBody] = useState('');
	const [visibility, setVisibility] = useState<string>(VISIBILITIES[0]);

	const options = useMemo(() => {
		const values = new Set<string>(VISIBILITIES);
		for (const post of loaded) if (post.visibility) values.add(post.visibility);
		for (const post of drafts) if (post.visibility) values.add(post.visibility);
		return [...values];
	}, [drafts, loaded]);
	const posts = useMemo(() => {
		const all = [...drafts, ...loaded];
		const visible = selected.size === 0 ? all : all.filter((post) => selected.has(post.visibility));
		return visible.sort((a, b) => b.postedOn.localeCompare(a.postedOn) || a.title.localeCompare(b.title));
	}, [drafts, loaded, selected]);
	const days = useMemo(() => {
		const groups: { key: string; day?: string; detail?: string; posts: DiaryPost[] }[] = [];
		for (const post of posts) {
			const label = formatDiaryDay(post.postedOn);
			const key = label ? post.postedOn : post.id;
			const last = groups[groups.length - 1];
			if (last && last.key === key) {
				last.posts.push(post);
				continue;
			}
			groups.push({ key, day: label?.day, detail: label?.detail, posts: [post] });
		}
		return groups;
	}, [posts]);

	const resetDraft = () => {
		setTitle('');
		setBody('');
		setVisibility(VISIBILITIES[0]);
	};

	return (
		<KeskaPage measure="fluid">
			<div className="flex flex-none! flex-wrap items-center gap-2 px-12 pt-1">
				<Button type="button" variant="outline" size="small" onClick={() => setOpen(true)}>
					<Icon aria-hidden name="Plus" size={12} />
					Create
				</Button>
				<FilterButton label="Visibility" options={options} selected={selected} onChange={setSelected} />
			</div>
			<ScrollAreaWide className="min-h-0 flex-1" noBottomPadding orientation="vertical">
				{posts.length === 0 ? (
					<p className="m-0 px-12 py-8 text-sm text-text-muted">No posts match this filter.</p>
				) : (
					<div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-6 px-12 py-2">
						{days.map((group) => (
							<div key={group.key} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-6">
								<div className="pt-3">
									{group.day ? (
										<>
											<div className="text-body-strong text-foreground">{group.day}</div>
											{group.detail ? <div className="text-label text-muted-foreground">{group.detail}</div> : null}
										</>
									) : null}
								</div>
								<div className="flex min-w-0 flex-col">
									{group.posts.map((post) => (
										<DiaryPostCard key={post.id} post={post} />
									))}
								</div>
							</div>
						))}
					</div>
				)}
			</ScrollAreaWide>
			<Dialog
				open={open}
				onOpenChange={(next) => {
					setOpen(next);
					if (!next) resetDraft();
				}}
			>
				<DialogContent layout="form" size="lg">
					<DialogHeader>
						<DialogTitle>Create diary post</DialogTitle>
						<DialogDescription>
							A note on this project. It can point at a phase, a document, or a hold.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-4">
						<label className="flex flex-col gap-1 text-sm" htmlFor="diary-title">
							Title
							<Input id="diary-title" value={title} onChange={(event) => setTitle(event.target.value)} />
						</label>
						<label className="flex flex-col gap-1 text-sm" htmlFor="diary-body">
							Body
							<Textarea id="diary-body" value={body} onChange={(event) => setBody(event.target.value)} rows={5} />
						</label>
						<div className="flex flex-col gap-1 text-sm">
							<span>Visibility</span>
							<Select value={visibility} onValueChange={(value) => value && setVisibility(value)}>
								<SelectTrigger aria-label="Visibility">{visibility}</SelectTrigger>
								<SelectContent>
									{VISIBILITIES.map((item) => (
										<SelectItem key={item} value={item}>
											{item}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={!title.trim()}
							onClick={() => {
								const projectId = loaded[0]?.projectId ?? '';
								setDrafts((current) => [
									{
										type: 'diary-post',
										id: `diary-draft-${current.length + 1}`,
										title: title.trim(),
										body: body.trim(),
										postedOn: todayIso(),
										visibility,
										author: 'You',
										related: [],
										tags: [],
										commentCount: 0,
										fileName: '',
										fileSizeBytes: 0,
										projectId,
										phaseId: '',
									},
									...current,
								]);
								setOpen(false);
								resetDraft();
							}}
						>
							Create
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</KeskaPage>
	);
}
