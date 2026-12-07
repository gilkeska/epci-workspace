import { OrmenMark } from '../brand/OrmenMark';

/** Compact session wait inside the auth card. It does not cover the page. */
export function AuthPending({ label, fill = false }: { label: string; fill?: boolean }) {
	return (
		<div className={fill ? 'epci-arrival' : 'epci-arrival epci-arrival--compact'} role="status" aria-label={label}>
			{fill ? <p className="epci-lockup__name">{label}</p> : <OrmenMark className="epci-arrival__mark" />}
		</div>
	);
}
