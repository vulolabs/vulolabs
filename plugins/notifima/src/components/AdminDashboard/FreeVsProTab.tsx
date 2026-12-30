import React from 'react';
import {
	ColumnComponent,
	ContainerComponent,
	FeatureComparisonComponent,
	getFeatureComparisonCounts,
	ProPitchComponent,
} from '@zyra/components';
import { __, sprintf } from '@wordpress/i18n';
import { LICENSES } from '../../services/pro';

interface Feature {
	name: string;
	free: boolean | string;
	pro: boolean | string;
	/** Planned for Pro but not released yet: tagged "Coming soon" rather than "Pro only". */
	comingSoon?: boolean;
}

interface Section {
	title: string;
	features: Feature[];
}
const sections: Section[] = [
	{
		title: __(
			'Never Miss a Sale Opportunity',
			'woocommerce-product-stock-alert'
		),
		features: [
			{
				name: __(
					'Back-in-stock subscription form',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Automatic restock email notifications',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Admin alerts for new subscriptions',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Support for guest and logged-in customers',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Prevent duplicate subscriptions',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Works with WooCommerce backorders',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
		],
	},
	{
		title: __(
			'Customize the Subscriber Experience',
			'woocommerce-product-stock-alert'
		),
		features: [
			{
				name: __(
					'Customize subscription form text and styling',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Customize email headings and subjects',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'WPML compatibility',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Customer self-service subscription dashboard',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'View and manage product waitlists',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'One-click unsubscribe from notifications',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __(
			'Grow and Engage Your Subscriber List',
			'woocommerce-product-stock-alert'
		),
		features: [
			{
				name: __(
					'Double opt-in subscription confirmation',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Ensure genuine subscriber interest',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Mailchimp integration',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Instant subscriber syncing',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Automated list management',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Batch synchronization options',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Enhanced customer segmentation',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Track email delivery and unsubscribe status',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __(
			'Subscriber Management & Reporting',
			'woocommerce-product-stock-alert'
		),
		features: [
			{
				name: __(
					'Export subscriber list from WordPress tools',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Advanced subscriber export with names, emails, and dates',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Subscription management dashboard',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Sort subscriptions by products and dates',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __(
			'Smart Inventory Management',
			'woocommerce-product-stock-alert'
		),
		features: [
			{
				name: __(
					'Export shop stock data',
					'woocommerce-product-stock-alert'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Inventory manager dashboard',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'View and manage all products centrally',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Quick edit stock, SKU, and product data',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Import and update inventory via CSV',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Product stock history and movement logs',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
				comingSoon: true,
			},
		],
	},
	{
		title: __(
			'Security & Spam Protection',
			'woocommerce-product-stock-alert'
		),
		features: [
			{
				name: __(
					'Smart ReCAPTCHA protection',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Block automated spam subscriptions',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Prevent fake subscriptions and maintain data quality',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Ensure notification compliance and sender reputation',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Block subscriptions from specific email addresses',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Block subscriptions from specific email domains',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Customize subscription restriction messages',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Create safe-sender email lists',
					'woocommerce-product-stock-alert'
				),
				free: false,
				pro: true,
			},
		],
	},
];

/** Counts, for the hero: what Free includes, and how many more Pro adds on top. */
const counts = getFeatureComparisonCounts(sections);

/**
 * Dashboard → Free vs Pro (free sites only): what Pro adds, feature by feature. One upgrade button at the top and one
 * at the end, both opening the Pro popup (features, plans, buy) like every other upgrade button in Notifima.
 */
const FreeVsProTab: React.FC = () => {
	const lowestPrice = LICENSES[0]?.price;
	const upgradeLabels = {
		upgrade: __('Upgrade to Pro', 'woocommerce-product-stock-alert'),
	};

	return (
		<ContainerComponent>
			<ColumnComponent>
				<ProPitchComponent
					variant="hero"
					productName={__(
						'Notifima Pro',
						'woocommerce-product-stock-alert'
					)}
					headline={__(
						'Everything in Free, plus the tools to keep waitlists clean and act on demand',
						'woocommerce-product-stock-alert'
					)}
					intro={__(
						'Keep every subscriber, email and setting you have today. Pro adds double opt-in, spam protection, Mailchimp, a full subscriber list and an inventory manager on top.',
						'woocommerce-product-stock-alert'
					)}
					price={
						lowestPrice &&
						sprintf(
							/* translators: %s: lowest Pro license price, e.g. $199. */
							__(
								'Plans from %s',
								'woocommerce-product-stock-alert'
							),
							lowestPrice
						)
					}
					guarantee={__(
						'15-day money-back guarantee',
						'woocommerce-product-stock-alert'
					)}
					stats={[
						{
							label: __(
								'Included in Free',
								'woocommerce-product-stock-alert'
							),
							value: counts.free,
						},
						{
							label: __(
								'More with Pro',
								'woocommerce-product-stock-alert'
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
						'woocommerce-product-stock-alert'
					)}
					description={__(
						'Pro includes every Free feature. Rows marked Pro only are what you unlock.',
						'woocommerce-product-stock-alert'
					)}
					labels={{
						feature: __(
							'Feature',
							'woocommerce-product-stock-alert'
						),
						free: __('Free', 'woocommerce-product-stock-alert'),
						pro: __('Pro', 'woocommerce-product-stock-alert'),
						proTag: __(
							'Pro only',
							'woocommerce-product-stock-alert'
						),
						comingSoon: __(
							'Coming soon',
							'woocommerce-product-stock-alert'
						),
						included: __(
							'Included',
							'woocommerce-product-stock-alert'
						),
						notIncluded: __(
							'Not included',
							'woocommerce-product-stock-alert'
						),
						addedWithPro: (count) =>
							sprintf(
								/* translators: %d: number of features only in Pro. */
								__(
									'+%d with Pro',
									'woocommerce-product-stock-alert'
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
							'woocommerce-product-stock-alert'
						),
						counts.proOnly
					)}
					intro={__(
						'Every plan includes every Pro feature. Plans differ only in how many sites you activate.',
						'woocommerce-product-stock-alert'
					)}
					labels={upgradeLabels}
				/>
			</ColumnComponent>
		</ContainerComponent>
	);
};

export default FreeVsProTab;
