import { __, sprintf } from '@wordpress/i18n';
import type { ProConfig } from '@zyra/core';
import { UTM } from './links';

/** Everything MooWoodle Pro adds, in the order the popup lists it. Also listed by Settings → License (ProPitch). */
export const PRO_FEATURES = [
	{
		icon: 'bulk-course-sync',
		title: __('Bulk Course Sync', 'moowoodle'),
		description: __(
			'Sync multiple Moodle™ courses to WordPress with one click.',
			'moowoodle'
		),
	},
	{
		icon: 'classroom-enrollment',
		title: __('Cohort Enrollment', 'moowoodle'),
		description: __(
			'Sell and enroll entire Moodle™ cohorts via WooCommerce.',
			'moowoodle'
		),
	},
	{
		icon: 'cohort',
		title: __('Group Enrollment', 'moowoodle'),
		description: __(
			'Map course variations to Moodle™ groups for targeted enrollment.',
			'moowoodle'
		),
	},
	{
		icon: 'global-community',
		title: __('Classroom Enrollment', 'moowoodle'),
		description: __(
			'Buy multiple seats and assign them to students or teams.',
			'moowoodle'
		),
	},
	{
		icon: 'gift-a-course',
		title: __('Gift a Course', 'moowoodle'),
		description: __(
			'Let customers purchase and gift courses to others.',
			'moowoodle'
		),
	},
	{
		icon: 'single-sign-on',
		title: __('Single Sign-On (SSO)', 'moowoodle'),
		description: __(
			'Access Moodle™ and WordPress with one login.',
			'moowoodle'
		),
	},
	{
		icon: 'bulk-course-sync',
		title: __('Smart Course Sync', 'moowoodle'),
		description: __(
			'Keep course details updated between Moodle™ and WordPress.',
			'moowoodle'
		),
	},
	{
		icon: 'subscription-courses',
		title: __('Subscription Courses', 'moowoodle'),
		description: __(
			'Offer courses with recurring subscription plans.',
			'moowoodle'
		),
	},
	{
		icon: 'company',
		title: __('IOMAD Company & Department Sync', 'moowoodle'),
		description: __(
			'Synchronize IOMAD companies and departments with WooCommerce and WordPress.',
			'moowoodle'
		),
	},
	{
		icon: 'company',
		title: __('IOMAD Company Licence Mapping', 'moowoodle'),
		description: __(
			'Sync company licence details and map company data to products, including creating or updating products.',
			'moowoodle'
		),
	},
	{
		icon: 'user-network-icon',
		title: __('Unified Access', 'moowoodle'),
		description: __(
			'Give learners one dashboard for all their courses.',
			'moowoodle'
		),
	},
];

/** License tiers: how many sites, the price, and the add-to-cart link. */
export const LICENSES = [
	{
		id: 'one',
		label: __('1 site', 'moowoodle'),
		price: '$199',
		link: `https://dualcube.com/product/moowoodle-pro/?add-to-cart=18156&${UTM}`,
	},
	{
		id: 'three',
		label: __('3 sites', 'moowoodle'),
		price: '$349',
		link: `https://dualcube.com/product/moowoodle-pro/?add-to-cart=18158&${UTM}`,
	},
	{
		id: 'ten',
		label: __('10 sites', 'moowoodle'),
		price: '$499',
		link: `https://dualcube.com/product/moowoodle-pro/?add-to-cart=18157&${UTM}`,
	},
];

/** What zyra's ProPopupComponent shows for this plugin. */
export const PRO_CONFIG: ProConfig = {
	features: PRO_FEATURES,
	licenses: LICENSES,
	labels: {
		pill: __('MooWoodle Pro', 'moowoodle'),
		title: __('Your students will love this', 'moowoodle'),
		description: __(
			'Bulk course sync, group and classroom enrollment, Single Sign-On, subscriptions, and IOMAD company and department management.',
			'moowoodle'
		),
		included: (feature) =>
			/* translators: %s: feature name. */
			sprintf(__('%s is included', 'moowoodle'), feature),
		everything: __('Everything in Pro', 'moowoodle'),
		license: __('license', 'moowoodle'),
		licenseSize: __('License size', 'moowoodle'),
		upgrade: __('Upgrade to Pro', 'moowoodle'),
		opensInNewTab: __('(opens in a new tab)', 'moowoodle'),
		moduleTitle: (name) =>
			/* translators: %s: module name. */
			sprintf(__('Turn on %s', 'moowoodle'), name),
		moduleDescription: (name) =>
			/* translators: %s: module name. */
			sprintf(
				__(
					'This needs the %s module. Switch it on under Settings → Modules, then come back.',
					'moowoodle'
				),
				name
			),
		openModules: __('Open Modules', 'moowoodle'),
		pluginTitle: (name) =>
			/* translators: %s: plugin name. */
			sprintf(__('Plugin required: %s', 'moowoodle'), name),
		pluginDescription: (name) =>
			/* translators: %s: plugin name. */
			sprintf(
				__(
					'This feature requires the "%s" plugin to be active.',
					'moowoodle'
				),
				name
			),
		getPlugin: __('Get the plugin', 'moowoodle'),
		managePlugins: __('Manage plugins', 'moowoodle'),
	},
};
