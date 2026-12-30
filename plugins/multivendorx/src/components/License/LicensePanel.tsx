/* global multivendorxAppLocalizer */
import { __ } from '@wordpress/i18n';
import { LicenseFormComponent } from '@zyra/components';
import ProPitch from './ProPitch';

/**
 * Settings → License. The form is zyra's LicenseFormComponent; this passes it this plugin's license data (PHP sends
 * an empty array rather than an object for users who can't manage the license, or without Pro) and its wording.
 * Without Pro there is no form to fill in, so the pitch is drawn: what Pro adds, what it costs, how to install it.
 */
const LicensePanel = () => (
	<LicenseFormComponent
		form={multivendorxAppLocalizer.pro_data?.license}
		fallback={<ProPitch />}
		activeDescription={__(
			'Pro features are active on this site. Deactivate to free this activation for another site.',
			'dc-woocommerce-multi-vendor'
		)}
		inactiveDescription={__(
			'Enter the API key from your account to unlock the Pro features on this site.',
			'dc-woocommerce-multi-vendor'
		)}
	/>
);

export default LicensePanel;
