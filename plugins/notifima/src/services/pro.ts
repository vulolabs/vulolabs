import { __, sprintf } from '@wordpress/i18n';
import type { ProConfig } from '@zyra/core';
import { UTM } from './links';

/** Everything Notifima Pro adds, in the order the popup lists it. Also listed by Settings → License (ProPitch). */
export const PRO_FEATURES = [
	{
		icon: 'double-opt-in',
		title: __('Double Opt-in', 'woocommerce-product-stock-alert'),
		description: __(
			'Confirm every signup via email for cleaner lists and better deliverability.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'ban-spam-mail',
		title: __('Ban Spam Mail', 'woocommerce-product-stock-alert'),
		description: __(
			'Keep your subscriber list clean from bots and unwanted registrations.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'form-recaptcha',
		title: __('reCAPTCHA Support', 'woocommerce-product-stock-alert'),
		description: __(
			'Protect waitlists from bots with built-in reCAPTCHA support.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'subscription-dashboard',
		title: __('Subscription Dashboard', 'woocommerce-product-stock-alert'),
		description: __(
			'View all requests and demand trends from one centralized place.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'subscription-details',
		title: __('Subscription Details', 'woocommerce-product-stock-alert'),
		description: __(
			'See who subscribed, which products are in demand, and track activity.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'export-subscribers',
		title: __('Export Subscribers', 'woocommerce-product-stock-alert'),
		description: __(
			'Download waitlist data anytime for reporting, marketing, or backup.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'mailchimp',
		title: __('Mailchimp Integration', 'woocommerce-product-stock-alert'),
		description: __(
			'Auto-sync subscribers for targeted email campaigns and nurture flows.',
			'woocommerce-product-stock-alert'
		),
	},
	{
		icon: 'export-import-stock',
		title: __('Inventory Manager', 'woocommerce-product-stock-alert'),
		description: __(
			'Edit stock in one table, and import or export it with a CSV.',
			'woocommerce-product-stock-alert'
		),
	},
];

/** License tiers: how many sites, the price, and the add-to-cart link. */
export const LICENSES = [
	{
		id: 'one',
		label: __('1 site', 'woocommerce-product-stock-alert'),
		price: '$49',
		link: `https://notifima.com/cart/?add-to-cart=699&variation_id=836&${UTM}`,
	},
	{
		id: 'three',
		label: __('3 sites', 'woocommerce-product-stock-alert'),
		price: '$69',
		link: `https://notifima.com/cart/?add-to-cart=699&variation_id=807&${UTM}`,
	},
	{
		id: 'ten',
		label: __('10 sites', 'woocommerce-product-stock-alert'),
		price: '$99',
		link: `https://notifima.com/cart/?add-to-cart=699&variation_id=808&${UTM}`,
	},
];

/** What zyra's ProPopupComponent shows for this plugin. */
export const PRO_CONFIG: ProConfig = {
	features: PRO_FEATURES,
	licenses: LICENSES,
	labels: {
		pill: __('Notifima Pro', 'woocommerce-product-stock-alert'),
		title: __('Never miss another sale', 'woocommerce-product-stock-alert'),
		description: __(
			'Double opt-in, spam protection, subscriber insights, Mailchimp and a full inventory manager, in the admin you already use.',
			'woocommerce-product-stock-alert'
		),
		included: (feature) =>
			/* translators: %s: feature name. */
			sprintf(
				__('%s is included', 'woocommerce-product-stock-alert'),
				feature
			),
		everything: __('Everything in Pro', 'woocommerce-product-stock-alert'),
		license: __('license', 'woocommerce-product-stock-alert'),
		licenseSize: __('License size', 'woocommerce-product-stock-alert'),
		upgrade: __('Upgrade to Pro', 'woocommerce-product-stock-alert'),
		opensInNewTab: __(
			'(opens in a new tab)',
			'woocommerce-product-stock-alert'
		),
		moduleTitle: (name) =>
			/* translators: %s: module name. */
			sprintf(__('Turn on %s', 'woocommerce-product-stock-alert'), name),
		moduleDescription: (name) =>
			/* translators: %s: module name. */
			sprintf(
				__(
					'This needs the %s module. Switch it on under Settings → Modules, then come back.',
					'woocommerce-product-stock-alert'
				),
				name
			),
		openModules: __('Open Modules', 'woocommerce-product-stock-alert'),
		pluginTitle: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__('Plugin required: %s', 'woocommerce-product-stock-alert'),
				name
			),
		pluginDescription: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__(
					'This feature requires the "%s" plugin to be active.',
					'woocommerce-product-stock-alert'
				),
				name
			),
		getPlugin: __('Get the plugin', 'woocommerce-product-stock-alert'),
		managePlugins: __('Manage plugins', 'woocommerce-product-stock-alert'),
	},
};
