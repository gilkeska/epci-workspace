import { IconSpinner } from '@keska/ui';

export function AuthPending({ label, fill = false }: { label: string; fill?: boolean }) {
	return (
		<div className={fill ? 'flex h-dvh items-center justify-center' : 'flex justify-center py-8'} role="status">
			<IconSpinner size="large" aria-label={label} />
		</div>
	);
}
