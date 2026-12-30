import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { PopupComponent, ProPopupComponent, type ProFeature, ButtonInput } from '@zyra/components';

interface UpgradeToProProps {
	className?: string;
	label?: string;
	icon?: string;
	/** The page or feature this button sits on; the popup lists it first. */
	feature?: ProFeature;
}

/**
 * Every "Upgrade to Pro" in the admin: opens the Pro popup (what Pro adds, with the buy button) in place, instead of
 * sending the store owner off to the shop before they have seen what they would get. The same popup zyra opens for a
 * locked setting (ProPopupComponent's upgrade variant).
 */
export function UpgradeToPro( { className = 'admin-btn btn-primary', label = __( 'Upgrade to Pro', 'vulocart' ), icon, feature }: UpgradeToProProps ) {
	const [ open, setOpen ] = useState( false );

	return (
		<>
			<ButtonInput unstyled type="button" className={ className } onClick={ () => setOpen( true ) }>
				{ icon && <i className={ `adminfont-${ icon }` } aria-hidden="true" /> }
				{ label }
			</ButtonInput>
			{ open && (
				<PopupComponent position="lightbox" open onClose={ () => setOpen( false ) } width={ 46 } height="auto">
					<ProPopupComponent feature={ feature } />
				</PopupComponent>
			) }
		</>
	);
}

export default UpgradeToPro;
