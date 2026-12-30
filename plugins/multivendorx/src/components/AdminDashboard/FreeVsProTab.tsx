import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import {
	ColumnComponent,
	ContainerComponent,
	FeatureComparisonComponent,
	getFeatureComparisonCounts,
	ProPitchComponent,
} from '@zyra/components';
import { LICENSES } from '../../services/pro';

interface Feature {
	name: string;
	free: boolean | string;
	pro: boolean | string;
	/** Another plugin the feature works with, e.g. "Needs WooCommerce Bookings". */
	note?: string;
}

interface Section {
	title: string;
	features: Feature[];
}

/** A feature in both Free and Pro. */
const free = (name: string, note?: string): Feature => ({
	name,
	free: true,
	pro: true,
	note,
});

/** A feature only in Pro. */
const pro = (name: string, note?: string): Feature => ({
	name,
	free: false,
	pro: true,
	note,
});

const needs = (plugin: string) =>
	sprintf(
		/* translators: %s: name of another WordPress plugin, e.g. "WooCommerce Bookings". */
		__('Needs %s', 'dc-woocommerce-multi-vendor'),
		plugin
	);

/*
 * Every module and setting MultiVendorX ships, Free or Pro, as the Modules screen and the settings mark them
 * (src/components/Modules/index.ts, `proSetting` in the settings). Grouped by what a marketplace owner sets out to do,
 * the way buyers compare marketplace plugins. Keep in step with the modules: a new module gets a row here.
 */
const sections: Section[] = [
	{
		title: __('Run your marketplace', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__(
					'Store dashboard for sellers on your site',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Store sign-up form you can customize',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Approve new stores, products and coupons before they go live',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Orders split by store automatically',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Marketplace reports for admin',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__('Announcements to all stores', 'dc-woocommerce-multi-vendor')
			),
			free(
				__(
					'Knowledgebase articles for stores',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Compliance checks on stores and listings',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Email and on-site notifications you can customize',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Store membership plans with their own limits and capabilities',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Franchise ordering, with orders assigned to the nearest store',
					'dc-woocommerce-multi-vendor'
				)
			),
		],
	},
	{
		title: __('Products you can sell', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__(
					'Simple products, physical or digital',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'One product sold by several stores (shared listing)',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Minimum and maximum order quantities',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'AI-written product descriptions and images',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(__('Variable products', 'dc-woocommerce-multi-vendor')),
			pro(__('Grouped products', 'dc-woocommerce-multi-vendor')),
			pro(
				__(
					'External and affiliate products',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__('Product bundles', 'dc-woocommerce-multi-vendor'),
				needs('Product Bundles')
			),
			pro(
				__('Gift cards', 'dc-woocommerce-multi-vendor'),
				needs('YITH WooCommerce Gift Cards')
			),
			pro(
				__(
					'Product add-ons, like gift wrap or engraving',
					'dc-woocommerce-multi-vendor'
				),
				needs('Product Add-Ons')
			),
			pro(
				__('Custom product fields', 'dc-woocommerce-multi-vendor'),
				needs('Advanced Custom Fields')
			),
		],
	},
	{
		title: __('Marketplace types', 'dc-woocommerce-multi-vendor'),
		features: [
			pro(
				__(
					'Bookings for services and equipment',
					'dc-woocommerce-multi-vendor'
				),
				needs('WooCommerce Bookings')
			),
			pro(
				__('Appointments', 'dc-woocommerce-multi-vendor'),
				needs('WooCommerce Appointments')
			),
			pro(
				__(
					'Accommodation and overnight stays',
					'dc-woocommerce-multi-vendor'
				),
				needs('WooCommerce Accommodation Bookings')
			),
			pro(
				__('Rentals', 'dc-woocommerce-multi-vendor'),
				needs('RnB – WooCommerce Rental & Bookings')
			),
			pro(__('Subscription products', 'dc-woocommerce-multi-vendor')),
			pro(
				__('Auctions', 'dc-woocommerce-multi-vendor'),
				needs('YITH WooCommerce Auctions')
			),
		],
	},
	{
		title: __('Tools for stores', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__(
					'Store policies: returns, refunds, shipping',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(__('Store location on a map', 'dc-woocommerce-multi-vendor')),
			free(
				__(
					'Privacy controls to show or hide store details',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Media library for each store',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Bulk import and export products with CSV',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Stock management, low-stock alerts and waitlists',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Opening hours shown on the store',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Vacation mode, with a notice for customers',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Staff accounts with role-based access',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Identity verification and a verified badge',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Store analytics, with Google Analytics',
					'dc-woocommerce-multi-vendor'
				)
			),
		],
	},
	{
		title: __('Commissions and payouts', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__(
					'Commission per order or per item, with tiers by price or order value',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Split tax and shipping between marketplace and store',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Store wallets with clearing period, reserve and payout minimum',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Automatic payouts: hourly, daily, weekly or monthly',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Pay stores by bank transfer, PayPal Payouts, Stripe Connect or cash',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Pass payment gateway fees to stores',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Choose who pays for coupons: marketplace or store',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Instant split payments with Stripe Marketplace',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Instant split payments with PayPal Marketplace',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Marketplace fees per order or per store',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Share a commission with a facilitator or agent',
					'dc-woocommerce-multi-vendor'
				)
			),
		],
	},
	{
		title: __('Shipping and delivery', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__(
					'Shipping by zone, country or distance',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__(
					'Shipment tracking with major carriers',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(__('Marketplace refunds', 'dc-woocommerce-multi-vendor')),
			pro(
				__(
					'Delivery stages: processing, shipped, delivered',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Shipping by weight, order value or quantity',
					'dc-woocommerce-multi-vendor'
				),
				needs('Table Rate Shipping')
			),
			pro(
				__('Shipping rate per product', 'dc-woocommerce-multi-vendor'),
				needs('Per Product Shipping for WooCommerce')
			),
			pro(
				__('Invoices and packing slips', 'dc-woocommerce-multi-vendor')
			),
			pro(
				__(
					'Shipping labels with ShipStation',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Print on demand with Printful',
					'dc-woocommerce-multi-vendor'
				)
			),
		],
	},
	{
		title: __('Customer experience', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__('Store ratings and reviews', 'dc-woocommerce-multi-vendor')
			),
			free(__('Follow a store', 'dc-woocommerce-multi-vendor')),
			free(
				__(
					'Product questions and answers',
					'dc-woocommerce-multi-vendor'
				)
			),
			free(
				__('Report a product or store', 'dc-woocommerce-multi-vendor')
			),
			pro(
				__(
					'Live chat between customers and stores',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Support tickets for each store',
					'dc-woocommerce-multi-vendor'
				)
			),
		],
	},
	{
		title: __('Marketing and growth', 'dc-woocommerce-multi-vendor'),
		features: [
			pro(
				__(
					'SEO for stores and products',
					'dc-woocommerce-multi-vendor'
				),
				needs('Yoast SEO or Rank Math')
			),
			pro(__('Paid product promotions', 'dc-woocommerce-multi-vendor')),
			pro(
				__(
					'Wholesale prices for selected customer groups',
					'dc-woocommerce-multi-vendor'
				)
			),
			pro(
				__(
					'Affiliate program for stores',
					'dc-woocommerce-multi-vendor'
				),
				needs('AffiliateWP')
			),
		],
	},
	{
		title: __('Works with', 'dc-woocommerce-multi-vendor'),
		features: [
			free(
				__(
					'Elementor store page designs',
					'dc-woocommerce-multi-vendor'
				),
				needs('Elementor')
			),
			free(
				__(
					'Multilingual stores and products',
					'dc-woocommerce-multi-vendor'
				),
				needs('WPML')
			),
			free(
				__('Social profiles for stores', 'dc-woocommerce-multi-vendor'),
				needs('BuddyPress')
			),
		],
	},
	{
		title: __('Support and updates', 'dc-woocommerce-multi-vendor'),
		features: [
			{
				name: __('Support', 'dc-woocommerce-multi-vendor'),
				free: __('Community forum', 'dc-woocommerce-multi-vendor'),
				pro: __('Priority support', 'dc-woocommerce-multi-vendor'),
			},
		],
	},
];

/** Counts, for the hero: what Free includes, and how many more Pro adds on top. */
const counts = getFeatureComparisonCounts(sections);

/**
 * Dashboard → Free vs Pro (free sites only): what Pro adds, feature by feature. One upgrade button at the top and one
 * at the end, both opening the Pro popup (features, plans, buy) like every other upgrade button in MultiVendorX.
 */
const FreeVsProTab: React.FC = () => {
	const lowestPrice = LICENSES[0]?.price;
	const upgradeLabels = {
		upgrade: __('Upgrade to Pro', 'dc-woocommerce-multi-vendor'),
	};

	return (
		<ContainerComponent>
			<ColumnComponent>
				<ProPitchComponent
					variant="hero"
					productName={'MultiVendorX Pro'}
					headline={__(
						'Everything in Free, plus memberships, verified stores and new ways to sell',
						'dc-woocommerce-multi-vendor'
					)}
					intro={__(
						'Keep every store, product and setting you have today. Pro adds store memberships, verification, bookings, subscriptions and more on top.',
						'dc-woocommerce-multi-vendor'
					)}
					price={
						lowestPrice &&
						sprintf(
							/* translators: %s: lowest Pro license price, e.g. $199. */
							__('Plans from %s', 'dc-woocommerce-multi-vendor'),
							lowestPrice
						)
					}
					stats={[
						{
							label: __(
								'Included in Free',
								'dc-woocommerce-multi-vendor'
							),
							value: counts.free,
						},
						{
							label: __(
								'More with Pro',
								'dc-woocommerce-multi-vendor'
							),
							value: `+${counts.proOnly}`,
							highlight: true,
						},
					]}
					labels={upgradeLabels}
				/>

				<FeatureComparisonComponent
					sections={sections}
					title={__(
						'Compare feature by feature',
						'dc-woocommerce-multi-vendor'
					)}
					description={__(
						'Pro includes every Free feature. Rows marked Pro are what you unlock.',
						'dc-woocommerce-multi-vendor'
					)}
					labels={{
						feature: __('Feature', 'dc-woocommerce-multi-vendor'),
						free: __('Free', 'dc-woocommerce-multi-vendor'),
						pro: __('Pro', 'dc-woocommerce-multi-vendor'),
						proTag: __('Pro', 'dc-woocommerce-multi-vendor'),
						included: __('Included', 'dc-woocommerce-multi-vendor'),
						notIncluded: __(
							'Not included',
							'dc-woocommerce-multi-vendor'
						),
						addedWithPro: (count) =>
							sprintf(
								/* translators: %d: number of features only in Pro. */
								__(
									'+%d with Pro',
									'dc-woocommerce-multi-vendor'
								),
								count
							),
					}}
				/>

				<ProPitchComponent
					variant="cta"
					headline={sprintf(
						/* translators: %d: number of features only in Pro. */
						__(
							'Unlock all %d Pro features today',
							'dc-woocommerce-multi-vendor'
						),
						counts.proOnly
					)}
					intro={__(
						'Every plan includes every Pro feature. Plans differ only in how many sites you activate.',
						'dc-woocommerce-multi-vendor'
					)}
					labels={upgradeLabels}
				/>
			</ColumnComponent>
		</ContainerComponent>
	);
};

export default FreeVsProTab;
