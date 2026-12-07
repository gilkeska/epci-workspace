/** Title and one line of text at the top of a place. Object pages leave the name to the top bar. */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
	return (
		<header className="flex max-w-2xl flex-col gap-1.5">
			<h1 className="m-0 text-[1.35rem] font-medium tracking-[-0.02em] text-text-primary">{title}</h1>
			{subtitle ? <p className="m-0 text-sm leading-relaxed text-text-secondary">{subtitle}</p> : null}
		</header>
	);
}
