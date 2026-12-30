/* global multivendorxAppLocalizer */
import { __, sprintf } from '@wordpress/i18n';
import type { ProConfig } from '@zyra/core';

/** Everything MultiVendorX Pro adds, in the order the popup lists it. */
export const PRO_FEATURES = [
	{
		icon: 'commission',
		title: __(
			'Membership Rewards & Commission',
			'dc-woocommerce-multi-vendor'
		),
		description: __(
			'Charge your sellers a monthly or yearly membership fee to sell on your marketplace - predictable revenue every month.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'store-policy',
		title: __('Verified Stores Only', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Screen stores with document verification and approval - build a trusted marketplace from day one.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'marketplace',
		title: __('Diversified Marketplace', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Enable bookings, subscriptions, and auctions to boost sales and engagement.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'store-inventory',
		title: __('Vacation Mode for Stores', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Stores can pause their stores temporarily with automatic buyer notifications - no missed messages.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'out-of-stock',
		title: __('Never Run Out of Stock', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Real-time inventory tracking with automatic low-stock alerts keeps sellers prepared and buyers happy.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'notification',
		title: __('Autopilot Notifications', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Automatic emails and alerts for every order, refund, and payout - everyone stays in the loop.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'staff-manager',
		title: __('Staff Manager', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Empower stores to manage their team with role-based access and permissions.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'business-hours',
		title: __('Business Hours', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Let stores set their operating hours for better customer expectations.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'wholesale',
		title: __('Wholesale', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Enable bulk pricing and wholesale options to attract B2B buyers.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'paypal-marketplace',
		title: __('PayPal Marketplace', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Split payments automatically to stores via PayPal - seamless payouts.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'stripe-marketplace',
		title: __('Stripe Marketplace', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Instant vendor payouts with Stripe Connect - fast and secure.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'facilitator',
		title: __('Facilitator', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Manage complex commission structures with advanced calculation rules.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'user-network-icon',
		title: __('Franchises', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Create multi-location marketplace networks with centralized control.',
			'dc-woocommerce-multi-vendor'
		),
	},
	{
		icon: 'franchises-module',
		title: __('Invoice & Packing Slip', 'dc-woocommerce-multi-vendor'),
		description: __(
			'Professional invoices and packing slips for every order - build trust and credibility.',
			'dc-woocommerce-multi-vendor'
		),
	},
];

/** The Pro plans the popup offers, cheapest first: sites, price and the add-to-cart link. */
export const LICENSES = [
	{
		id: 'one',
		label: __('1 site', 'dc-woocommerce-multi-vendor'),
		price: '$299',
		link: 'https://multivendorx.com/cart/?add-to-cart=143434&variation_id=143443&attribute_pa_site-license=1-site-yearly&utm_source=wpadmin&utm_medium=pluginsettings&utm_campaign=multivendorx',
	},
	{
		id: 'three',
		label: __('3 sites', 'dc-woocommerce-multi-vendor'),
		price: '$399',
		link: 'https://multivendorx.com/cart/?add-to-cart=143434&variation_id=143445&attribute_pa_site-license=3-site-yearly&utm_source=wpadmin&utm_medium=pluginsettings&utm_campaign=multivendorx',
	},
	{
		id: 'ten',
		label: __('10 sites', 'dc-woocommerce-multi-vendor'),
		price: '$499',
		link: 'https://multivendorx.com/cart/?add-to-cart=143434&variation_id=143440&attribute_pa_site-license=10-site-yearly&utm_source=wpadmin&utm_medium=pluginsettings&utm_campaign=multivendorx',
	},
];

/** What zyra's ProPopupComponent shows for this plugin. A function, as the localizer is read when it is called. */
export const getProConfig = (): ProConfig => ({
	features: PRO_FEATURES,
	licenses: LICENSES,
	modulesUrl: (id) =>
		`${multivendorxAppLocalizer.admin_url}admin.php?page=multivendorx#&tab=settings&subtab=modules&module=${id}`,
	pluginsUrl: `${multivendorxAppLocalizer.admin_url}plugins.php`,
	labels: {
		pill: __('MultiVendorX Pro', 'dc-woocommerce-multi-vendor'),
		title: __(
			'Upgrade every marketplace needs',
			'dc-woocommerce-multi-vendor'
		),
		description: __(
			'Recurring revenue for you, more ways for stores to sell, and operations that run themselves.',
			'dc-woocommerce-multi-vendor'
		),
		included: (feature) =>
			/* translators: %s: feature name. */
			sprintf(
				__('%s is included', 'dc-woocommerce-multi-vendor'),
				feature
			),
		everything: __('Everything in Pro', 'dc-woocommerce-multi-vendor'),
		license: __('license', 'dc-woocommerce-multi-vendor'),
		licenseSize: __('License size', 'dc-woocommerce-multi-vendor'),
		upgrade: __('Upgrade to Pro', 'dc-woocommerce-multi-vendor'),
		opensInNewTab: __(
			'(opens in a new tab)',
			'dc-woocommerce-multi-vendor'
		),
		moduleTitle: (name) =>
			/* translators: %s: module name. */
			sprintf(__('Activate %s', 'dc-woocommerce-multi-vendor'), name),
		moduleDescription: (name) =>
			/* translators: %s: module name. */
			sprintf(
				__(
					'This feature is currently unavailable. To activate it, please enable the %s',
					'dc-woocommerce-multi-vendor'
				),
				name
			),
		openModules: __('Enable Now', 'dc-woocommerce-multi-vendor'),
		pluginTitle: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__('Plugin Required: %s', 'dc-woocommerce-multi-vendor'),
				name
			),
		pluginDescription: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__(
					'This feature requires the "%s" plugin to be active.',
					'dc-woocommerce-multi-vendor'
				),
				name
			),
		getPlugin: __('Activate Plugin', 'dc-woocommerce-multi-vendor'),
		managePlugins: __('Activate Plugin', 'dc-woocommerce-multi-vendor'),
	},
});
