/* global moowoodleAppLocalizer */
import { __ } from '@wordpress/i18n';
import { ProPitchComponent, ProPopupComponent } from '@zyra/components';
import { LICENSES, PRO_FEATURES } from '../../services/pro';
import { ACCOUNT_URL } from '../../services/links';

/**
 * Settings → License without MooWoodle Pro: zyra's ProPitchComponent with this plugin's texts. Features and plans come
 * from services/pro.ts, as the Pro popup does, so the two never disagree on what Pro costs or includes.
 */
const ProPitch = () => (
	<ProPitchComponent
		productName={__('MooWoodle Pro', 'moowoodle')}
		headline={__(
			'Turn your Moodle™ and IOMAD learning sites into a learning business',
			'moowoodle'
		)}
		intro={__(
			'MooWoodle connects courses to WooCommerce. Pro adds group, classroom and subscription selling, automated course sync, Single Sign-On, and IOMAD company and department synchronization.',
			'moowoodle'
		)}
		guarantee={__(
			'15-day money-back guarantee. Your courses, products and enrollments stay as they are.',
			'moowoodle'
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
		boughtHeading={__('Already bought MooWoodle Pro?', 'moowoodle')}
		steps={[
			{
				title: __('Download it', 'moowoodle'),
				description: __(
					'Get the plugin file and your license key from your account.',
					'moowoodle'
				),
				link: {
					label: __('My account', 'moowoodle'),
					href: ACCOUNT_URL,
					external: true,
				},
			},
			{
				title: __('Install and activate it', 'moowoodle'),
				description: __(
					'Upload the file under Plugins → Add New Plugin, then activate it.',
					'moowoodle'
				),
				link: {
					label: __('Upload plugin', 'moowoodle'),
					href: `${moowoodleAppLocalizer.admin_url}plugin-install.php?tab=upload`,
				},
			},
			{
				title: __('Enter your license key', 'moowoodle'),
				description: __(
					'Come back to this tab: the license form appears here once MooWoodle Pro is active.',
					'moowoodle'
				),
			},
		]}
		popupContent={<ProPopupComponent />}
		labels={{
			upgrade: __('Upgrade to Pro', 'moowoodle'),
			compare: __('Compare Free vs Pro', 'moowoodle'),
			whatProAdds: __('What Pro adds', 'moowoodle'),
			pickPlan: __('Pick a plan', 'moowoodle'),
			planDescription: __(
				'Every plan includes every Pro feature. Plans differ only in how many sites you can activate.',
				'moowoodle'
			),
			buyNow: __('Buy now', 'moowoodle'),
			opensInNewTab: __('(opens in a new tab)', 'moowoodle'),
		}}
	/>
);

export default ProPitch;
