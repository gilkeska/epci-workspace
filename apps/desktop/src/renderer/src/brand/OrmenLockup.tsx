import { OrmenMark } from './OrmenMark';

/** Mark and name, used while the app is still arriving. */
export function OrmenLockup() {
	return (
		<div className="epci-lockup">
			<OrmenMark className="epci-lockup__mark" />
			<p className="epci-lockup__name">Ormen</p>
		</div>
	);
}
