import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
	Button,
	PopoverMenu,
	PopoverMenuContent,
	PopoverMenuItem,
	PopoverMenuTrigger,
} from '@keska/ui';
import { Fragment } from 'react';
import type { RouteCrumb, WorkspaceRoute } from './workspaceRoute';

/** One step in the top-bar path: default control type, bubble only while the pointer is over a step the person can open. */
export const pathCrumbClass =
	'max-w-48 truncate rounded-md px-1.5 py-0.5 text-[length:var(--control-font-size-default)] font-[var(--font-weight-prose)] leading-[var(--control-line-height-default)] tracking-[var(--control-letter-spacing)] text-text-primary';

export function WorkspaceLocation({
	crumbs,
	onOpen,
}: {
	crumbs: RouteCrumb[];
	onOpen: (route: WorkspaceRoute) => void;
}) {
	const shown = collapseCrumbs(crumbs);
	return (
		<Breadcrumb aria-label="Location" className="min-w-0">
			<BreadcrumbList className="keska-top-bar-breadcrumb-list min-w-0 flex-nowrap">
				{shown.map((crumb, index) => (
					<Fragment
						key={
							crumb.kind === 'more'
								? 'earlier-steps'
								: `${crumb.crumb.label}-${crumb.crumb.route?.focus.kind ?? 'current'}`
						}
					>
						{index > 0 ? <BreadcrumbSeparator /> : null}
						<BreadcrumbItem className="min-w-0">
							{crumb.kind === 'more' ? (
								<PopoverMenu>
									<PopoverMenuTrigger
										nativeButton
										render={
											<Button
												type="button"
												variant="ghost"
												size="inline"
												className={pathCrumbClass}
												aria-label="Earlier steps"
											>
												…
											</Button>
										}
									/>
									<PopoverMenuContent align="start">
										{crumb.crumbs.map((hidden) => (
											<PopoverMenuItem
												key={hidden.label}
												onClick={hidden.route ? () => onOpen(hidden.route as WorkspaceRoute) : undefined}
											>
												{hidden.label}
											</PopoverMenuItem>
										))}
									</PopoverMenuContent>
								</PopoverMenu>
							) : (
								<CrumbLabel crumb={crumb.crumb} current={index === shown.length - 1} onOpen={onOpen} />
							)}
						</BreadcrumbItem>
					</Fragment>
				))}
			</BreadcrumbList>
		</Breadcrumb>
	);
}

type Shown = { kind: 'crumb'; crumb: RouteCrumb } | { kind: 'more'; crumbs: RouteCrumb[] };

function collapseCrumbs(crumbs: RouteCrumb[]): Shown[] {
	if (crumbs.length <= 4) return crumbs.map((crumb) => ({ kind: 'crumb', crumb }));
	return [
		{ kind: 'crumb', crumb: crumbs[0] as RouteCrumb },
		{ kind: 'more', crumbs: crumbs.slice(1, -2) },
		...crumbs.slice(-2).map((crumb) => ({ kind: 'crumb' as const, crumb })),
	];
}

function CrumbLabel({
	crumb,
	current,
	onOpen,
}: {
	crumb: RouteCrumb;
	current: boolean;
	onOpen: (route: WorkspaceRoute) => void;
}) {
	if (current || !crumb.route) {
		return (
			<BreadcrumbPage className={pathCrumbClass} title={crumb.label}>
				{crumb.label}
			</BreadcrumbPage>
		);
	}
	const route = crumb.route;
	return (
		<Button
			type="button"
			variant="ghost"
			size="inline"
			className={`${pathCrumbClass} hover:text-text-primary`}
			title={crumb.label}
			onClick={() => onOpen(route)}
		>
			<span className="truncate">{crumb.label}</span>
		</Button>
	);
}
