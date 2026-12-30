/* global notifimaAppLocalizer */
import { __ } from '@wordpress/i18n';
import { ProPitchComponent, ProPopupComponent } from '@zyra/components';
import { LICENSES, PRO_FEATURES } from '../../services/pro';
import { ACCOUNT_URL } from '../../services/links';

/**
 * Settings → License without Notifima Pro: zyra's ProPitchComponent with this plugin's texts. Features and plans come
 * from services/pro.ts, as the Pro popup does, so the two never disagree on what Pro costs or includes.
 */
const ProPitch = () => (
	<ProPitchComponent
		productName={__('Notifima Pro', 'woocommerce-product-stock-alert')}
		headline={__(
			'Turn every out-of-stock visit into a sale',
			'woocommerce-product-stock-alert'
		)}
		intro={__(
			'Notifima lets shoppers ask to be told when a product is back. Pro keeps that list clean and genuine, shows you which products people are waiting for, syncs them to Mailchimp and lets you manage stock for the whole store from one table.',
			'woocommerce-product-stock-alert'
		)}
		guarantee={__(
			'15-day money-back guarantee. Your subscribers and settings stay as they are.',
			'woocommerce-product-stock-alert'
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
			'Already bought Notifima Pro?',
			'woocommerce-product-stock-alert'
		)}
		steps={[
			{
				title: __('Download it', 'woocommerce-product-stock-alert'),
				description: __(
					'Get the plugin file and your license key from your account.',
					'woocommerce-product-stock-alert'
				),
				link: {
					label: __('My account', 'woocommerce-product-stock-alert'),
					href: ACCOUNT_URL,
					external: true,
				},
			},
			{
				title: __(
					'Install and activate it',
					'woocommerce-product-stock-alert'
				),
				description: __(
					'Upload the file under Plugins → Add New Plugin, then activate it.',
					'woocommerce-product-stock-alert'
				),
				link: {
					label: __(
						'Upload plugin',
						'woocommerce-product-stock-alert'
					),
					href: `${notifimaAppLocalizer.admin_url}plugin-install.php?tab=upload`,
				},
			},
			{
				title: __(
					'Enter your license key',
					'woocommerce-product-stock-alert'
				),
				description: __(
					'Come back to this tab: the license form appears here once Notifima Pro is active.',
					'woocommerce-product-stock-alert'
				),
			},
		]}
		popupContent={<ProPopupComponent />}
		labels={{
			upgrade: __('Upgrade to Pro', 'woocommerce-product-stock-alert'),
			compare: __(
				'Compare Free vs Pro',
				'woocommerce-product-stock-alert'
			),
			whatProAdds: __('What Pro adds', 'woocommerce-product-stock-alert'),
			pickPlan: __('Pick a plan', 'woocommerce-product-stock-alert'),
			planDescription: __(
				'Every plan includes every Pro feature. Plans differ only in how many sites you can activate.',
				'woocommerce-product-stock-alert'
			),
			buyNow: __('Buy now', 'woocommerce-product-stock-alert'),
			opensInNewTab: __(
				'(opens in a new tab)',
				'woocommerce-product-stock-alert'
			),
		}}
	/>
);

export default ProPitch;
