/* global catalogxAppLocalizer */
import { __ } from '@wordpress/i18n';
import { ProPitchComponent, ProPopupComponent } from '@zyra/components';
import { LICENSES, PRO_FEATURES } from '../../services/pro';
import { ACCOUNT_URL } from '../../services/links';

/**
 * Settings → License without CatalogX Pro: zyra's ProPitchComponent with this plugin's texts. Features and plans come
 * from services/pro.ts, as the Pro popup does, so the two never disagree on what Pro costs or includes.
 */
const ProPitch = () => (
	<ProPitchComponent
		productName={__('CatalogX Pro', 'woocommerce-catalog-enquiry')}
		headline={__(
			'Turn every enquiry into a quote, and every quote into an order',
			'woocommerce-catalog-enquiry'
		)}
		intro={__(
			'CatalogX lets customers ask about a product. Pro answers with professional quotes, sells to wholesale buyers at their own prices, and runs every conversation from one inbox.',
			'woocommerce-catalog-enquiry'
		)}
		guarantee={__(
			'15-day money-back guarantee. Your products, enquiries and settings stay as they are.',
			'woocommerce-catalog-enquiry'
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
			'Already bought CatalogX Pro?',
			'woocommerce-catalog-enquiry'
		)}
		steps={[
			{
				title: __('Download it', 'woocommerce-catalog-enquiry'),
				description: __(
					'Get the plugin file and your license key from your account.',
					'woocommerce-catalog-enquiry'
				),
				link: {
					label: __('My account', 'woocommerce-catalog-enquiry'),
					href: ACCOUNT_URL,
					external: true,
				},
			},
			{
				title: __(
					'Install and activate it',
					'woocommerce-catalog-enquiry'
				),
				description: __(
					'Upload the file under Plugins → Add New Plugin, then activate it.',
					'woocommerce-catalog-enquiry'
				),
				link: {
					label: __('Upload plugin', 'woocommerce-catalog-enquiry'),
					href: `${catalogxAppLocalizer.url}plugin-install.php?tab=upload`,
				},
			},
			{
				title: __(
					'Enter your license key',
					'woocommerce-catalog-enquiry'
				),
				description: __(
					'Come back to this tab: the license form appears here once CatalogX Pro is active.',
					'woocommerce-catalog-enquiry'
				),
			},
		]}
		popupContent={<ProPopupComponent />}
		labels={{
			upgrade: __('Upgrade to Pro', 'woocommerce-catalog-enquiry'),
			compare: __('Compare Free vs Pro', 'woocommerce-catalog-enquiry'),
			whatProAdds: __('What Pro adds', 'woocommerce-catalog-enquiry'),
			pickPlan: __('Pick a plan', 'woocommerce-catalog-enquiry'),
			planDescription: __(
				'Every plan includes every Pro feature. Plans differ only in how many sites you can activate.',
				'woocommerce-catalog-enquiry'
			),
			buyNow: __('Buy now', 'woocommerce-catalog-enquiry'),
			opensInNewTab: __(
				'(opens in a new tab)',
				'woocommerce-catalog-enquiry'
			),
		}}
	/>
);

export default ProPitch;
