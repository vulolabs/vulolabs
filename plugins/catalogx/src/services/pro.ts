import { __, sprintf } from '@wordpress/i18n';
import type { ProConfig } from '@zyra/core';
import { UTM } from './links';
import notifimaLogo from '../assets/images/plugin-logos/notifima.png';

/** Everything CatalogX Pro adds, in the order the popup lists it. Also listed by Settings → License (ProPitch). */
export const PRO_FEATURES = [
	{
		icon: 'quote',
		title: __('Professional quotations', 'woocommerce-catalog-enquiry'),
		description: __(
			'Create, send and approve quotes with expiry dates and PDF downloads.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'wholesale',
		title: __('Wholesale selling', 'woocommerce-catalog-enquiry'),
		description: __(
			'Wholesale roles, pricing and order forms for your B2B buyers.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'rules',
		title: __('Dynamic pricing rules', 'woocommerce-catalog-enquiry'),
		description: __(
			'Prices by role, customer, product, category or quantity.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'multi-product',
		title: __('Multi-product enquiries', 'woocommerce-catalog-enquiry'),
		description: __(
			'One enquiry cart for several products, so one request covers them all.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'enquiry',
		title: __('Enquiry conversations', 'woocommerce-catalog-enquiry'),
		description: __(
			'Reply to every enquiry from one inbox, with files, tags and quotes.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'form-email',
		title: __('Form builder', 'woocommerce-catalog-enquiry'),
		description: __(
			'Enquiry, quote and wholesale forms that ask exactly what you need.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'catalog',
		title: __('Catalog Showcase', 'woocommerce-catalog-enquiry'),
		description: __(
			'Hide prices and Add to cart, or show buying and enquiring side by side.',
			'woocommerce-catalog-enquiry'
		),
	},
	{
		icon: 'mail',
		title: __('Email templates', 'woocommerce-catalog-enquiry'),
		description: __(
			'Design the enquiry, quote and wholesale emails your customers get.',
			'woocommerce-catalog-enquiry'
		),
	},
];

/** License tiers: how many sites, the price, and the add-to-cart link. */
export const LICENSES = [
	{
		id: 'one',
		label: __('1 site', 'woocommerce-catalog-enquiry'),
		price: '$129',
		link: `https://catalogx.com/cart/?add-to-cart=329&variation_id=3380&${UTM}`,
	},
	{
		id: 'three',
		label: __('3 sites', 'woocommerce-catalog-enquiry'),
		price: '$199',
		link: `https://catalogx.com/cart/?add-to-cart=329&variation_id=3381&${UTM}`,
	},
	{
		id: 'ten',
		label: __('10 sites', 'woocommerce-catalog-enquiry'),
		price: '$299',
		link: `https://catalogx.com/cart/?add-to-cart=329&variation_id=3382&${UTM}`,
	},
];

/** What zyra's ProPopupComponent shows for this plugin. */
export const PRO_CONFIG: ProConfig = {
	features: PRO_FEATURES,
	licenses: LICENSES,
	pluginLogos: { Notifima: notifimaLogo },
	labels: {
		pill: __('CatalogX Pro', 'woocommerce-catalog-enquiry'),
		title: __(
			'Turn product interest into sales',
			'woocommerce-catalog-enquiry'
		),
		description: __(
			'Quotations, wholesale selling, dynamic pricing and a real enquiry inbox, in the admin you already use.',
			'woocommerce-catalog-enquiry'
		),
		included: (feature) =>
			/* translators: %s: feature name. */
			sprintf(
				__('%s is included', 'woocommerce-catalog-enquiry'),
				feature
			),
		everything: __('Everything in Pro', 'woocommerce-catalog-enquiry'),
		license: __('license', 'woocommerce-catalog-enquiry'),
		licenseSize: __('License size', 'woocommerce-catalog-enquiry'),
		upgrade: __('Upgrade to Pro', 'woocommerce-catalog-enquiry'),
		opensInNewTab: __(
			'(opens in a new tab)',
			'woocommerce-catalog-enquiry'
		),
		moduleTitle: (name) =>
			/* translators: %s: module name. */
			sprintf(__('Turn on %s', 'woocommerce-catalog-enquiry'), name),
		moduleDescription: (name) =>
			/* translators: %s: module name. */
			sprintf(
				__(
					'This needs the %s module. Switch it on under Settings → Modules, then come back.',
					'woocommerce-catalog-enquiry'
				),
				name
			),
		openModules: __('Open Modules', 'woocommerce-catalog-enquiry'),
		pluginTitle: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__('Plugin required: %s', 'woocommerce-catalog-enquiry'),
				name
			),
		pluginDescription: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__(
					'This feature requires the "%s" plugin to be active.',
					'woocommerce-catalog-enquiry'
				),
				name
			),
		getPlugin: __('Get the plugin', 'woocommerce-catalog-enquiry'),
		managePlugins: __('Manage plugins', 'woocommerce-catalog-enquiry'),
	},
};
