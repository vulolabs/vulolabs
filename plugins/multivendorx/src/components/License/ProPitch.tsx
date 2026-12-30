/* global multivendorxAppLocalizer */
import { __ } from '@wordpress/i18n';
import { ProPitchComponent, ProPopupComponent } from '@zyra/components';
import { LICENSES } from '../../services/pro';
import { PRO_FEATURES } from '../../services/proFeatures';
import { ACCOUNT_URL } from '../../services/links';

/**
 * Settings → License without MultiVendorX Pro: zyra's ProPitchComponent with this plugin's texts. Features and plans come
 * from services/pro.ts, as the Pro popup does, so the two never disagree on what Pro costs or includes.
 */
const ProPitch = () => (
	<ProPitchComponent
		productName={__('MultiVendorX Pro', 'dc-woocommerce-multi-vendor')}
		headline={__(
			'Run a marketplace stores pay to join and buyers trust',
			'dc-woocommerce-multi-vendor'
		)}
		intro={__(
			'MultiVendorX lets stores sell on your site. Pro adds store memberships, verification, bookings, subscriptions and the tools to run them at scale.',
			'dc-woocommerce-multi-vendor'
		)}
		guarantee={__(
			'Your stores, products and settings stay as they are.',
			'dc-woocommerce-multi-vendor'
		)}
		features={PRO_FEATURES.map((f) => ({
			title: f.title,
			description: f.description,
			icon: f.icon,
		}))}
		plans={LICENSES.map((plan) => ({
			label: plan.label,
			price: plan.price,
			link: plan.link,
		}))}
		boughtHeading={__(
			'Already bought MultiVendorX Pro?',
			'dc-woocommerce-multi-vendor'
		)}
		steps={[
			{
				title: __('Download it', 'dc-woocommerce-multi-vendor'),
				description: __(
					'Get the plugin file and your license key from your account.',
					'dc-woocommerce-multi-vendor'
				),
				link: {
					label: __(
						'Sign in at multivendorx.com',
						'dc-woocommerce-multi-vendor'
					),
					href: ACCOUNT_URL,
					external: true,
				},
			},
			{
				title: __(
					'Install and activate it',
					'dc-woocommerce-multi-vendor'
				),
				description: __(
					'Upload the file under Plugins → Add New Plugin, then activate it.',
					'dc-woocommerce-multi-vendor'
				),
				link: {
					label: __('Upload plugin', 'dc-woocommerce-multi-vendor'),
					href: `${multivendorxAppLocalizer.admin_url}plugin-install.php?tab=upload`,
				},
			},
			{
				title: __(
					'Enter your license key',
					'dc-woocommerce-multi-vendor'
				),
				description: __(
					'Come back to this tab: the license form appears here once MultiVendorX Pro is active.',
					'dc-woocommerce-multi-vendor'
				),
			},
		]}
		popupContent={<ProPopupComponent />}
		labels={{
			upgrade: __('Upgrade to Pro', 'dc-woocommerce-multi-vendor'),
			compare: __('Compare Free vs Pro', 'dc-woocommerce-multi-vendor'),
			whatProAdds: __('What Pro adds', 'dc-woocommerce-multi-vendor'),
			pickPlan: __('Pick a plan', 'dc-woocommerce-multi-vendor'),
			planDescription: __(
				'Every plan includes every Pro feature. Plans differ only in how many sites you can activate.',
				'dc-woocommerce-multi-vendor'
			),
			buyNow: __('Buy now', 'dc-woocommerce-multi-vendor'),
			opensInNewTab: __(
				'(opens in a new tab)',
				'dc-woocommerce-multi-vendor'
			),
		}}
	/>
);

export default ProPitch;
