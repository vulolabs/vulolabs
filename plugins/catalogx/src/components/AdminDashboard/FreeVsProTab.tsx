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
}

interface Section {
	title: string;
	features: Feature[];
}
const sections: Section[] = [
	{
		title: __('Core features', 'woocommerce-catalog-enquiry'),
		features: [
			{
				name: __('Enquiry management', 'woocommerce-catalog-enquiry'),
				free: true,
				pro: true,
			},
			{
				name: __('Catalog mode', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Quotation management', 'woocommerce-catalog-enquiry'),
				free: true,
				pro: true,
			},
			{
				name: __('Wholesale pricing', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Dynamic pricing', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Live page builder', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Form builder', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Blocks & shortcodes', 'woocommerce-catalog-enquiry'),
		features: [
			{
				name: __('Enquiry button', 'woocommerce-catalog-enquiry'),
				free: true,
				pro: true,
			},
			{
				name: __('Quote button', 'woocommerce-catalog-enquiry'),
				free: true,
				pro: true,
			},
			{
				name: __('Enquiry cart', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Quote cart', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Multi enquiry button', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Wholesale pricing block',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Dynamic pricing block',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Live page builder', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Form builder', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Enquiry features', 'woocommerce-catalog-enquiry'),
		features: [
			{
				name: __(
					'Flexible enquiry form display',
					'woocommerce-catalog-enquiry'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Product links in enquiry emails',
					'woocommerce-catalog-enquiry'
				),
				free: true,
				pro: true,
			},
			{
				name: __('WPML compatibility', 'woocommerce-catalog-enquiry'),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Custom enquiry form position',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Multi enquiry support',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Enquiry cart', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Enquiry email templates',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Form builder', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Enquiry management dashboard',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Combined selling and enquiry mode',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Quotation features', 'woocommerce-catalog-enquiry'),
		features: [
			{
				name: __('Add to quote button', 'woocommerce-catalog-enquiry'),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Variable product support',
					'woocommerce-catalog-enquiry'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Universal quote access',
					'woocommerce-catalog-enquiry'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Cart to quote conversion',
					'woocommerce-catalog-enquiry'
				),
				free: true,
				pro: true,
			},
			{
				name: __(
					'Customizable quote button',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('PDF quote viewing', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Custom thank you page',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Custom quote creation',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Quote acceptance and rejection',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Admin quote notifications',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'User quote management',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Quote expiration', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Wholesale pricing', 'woocommerce-catalog-enquiry'),
		features: [
			{
				name: __(
					'Wholesale customer role',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Show or hide retail prices',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Wholesale pricing fields',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Coupon restrictions for wholesalers',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Hide products without wholesale pricing',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Global wholesale pricing',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Minimum cart quantity',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Per-product minimum quantity',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Wholesale order form', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __('Percentage discounts', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Fixed amount discounts',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Per-user wholesale pricing',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Dynamic pricing', 'woocommerce-catalog-enquiry'),
		features: [
			{
				name: __(
					'Role-based pricing rules',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Customer-specific pricing',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Fixed pricing adjustments',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Discounts and markups',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Bulk pricing adjustments',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Quantity-based pricing',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Replace product prices with markups',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Custom user roles', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Drag-and-drop rule priority',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Product-level pricing rules',
					'woocommerce-catalog-enquiry'
				),
				free: false,
				pro: true,
			},
			{
				name: __('Multi-tier pricing', 'woocommerce-catalog-enquiry'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Category-based pricing rules',
					'woocommerce-catalog-enquiry'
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
 * at the end, both opening the Pro popup (features, plans, buy) like every other upgrade button in CatalogX.
 */
const FreeVsProTab: React.FC = () => {
	const lowestPrice = LICENSES[0]?.price;
	const upgradeLabels = {
		upgrade: __('Upgrade to Pro', 'woocommerce-catalog-enquiry'),
	};

	return (
		<ContainerComponent>
			<ColumnComponent>
				<ProPitchComponent
					variant="hero"
					productName={__(
						'CatalogX Pro',
						'woocommerce-catalog-enquiry'
					)}
					headline={__(
						'Everything in Free, plus quotations, wholesale selling and pricing rules',
						'woocommerce-catalog-enquiry'
					)}
					intro={__(
						'Keep every product, enquiry and setting you have today. Pro adds an enquiry inbox, professional quotes and B2B selling on top.',
						'woocommerce-catalog-enquiry'
					)}
					price={
						lowestPrice &&
						sprintf(
							/* translators: %s: lowest Pro license price, e.g. $199. */
							__('Plans from %s', 'woocommerce-catalog-enquiry'),
							lowestPrice
						)
					}
					guarantee={__(
						'15-day money-back guarantee',
						'woocommerce-catalog-enquiry'
					)}
					stats={[
						{
							label: __(
								'Included in Free',
								'woocommerce-catalog-enquiry'
							),
							value: counts.free,
						},
						{
							label: __(
								'More with Pro',
								'woocommerce-catalog-enquiry'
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
						'woocommerce-catalog-enquiry'
					)}
					description={__(
						'Pro includes every Free feature. Rows marked Pro only are what you unlock.',
						'woocommerce-catalog-enquiry'
					)}
					labels={{
						feature: __('Feature', 'woocommerce-catalog-enquiry'),
						free: __('Free', 'woocommerce-catalog-enquiry'),
						pro: __('Pro', 'woocommerce-catalog-enquiry'),
						proTag: __('Pro only', 'woocommerce-catalog-enquiry'),
						included: __('Included', 'woocommerce-catalog-enquiry'),
						notIncluded: __(
							'Not included',
							'woocommerce-catalog-enquiry'
						),
						addedWithPro: (count) =>
							sprintf(
								/* translators: %d: number of features only in Pro. */
								__(
									'+%d with Pro',
									'woocommerce-catalog-enquiry'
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
							'woocommerce-catalog-enquiry'
						),
						counts.proOnly
					)}
					intro={__(
						'Every plan includes every Pro feature. Plans differ only in how many sites you activate.',
						'woocommerce-catalog-enquiry'
					)}
					labels={upgradeLabels}
				/>
			</ColumnComponent>
		</ContainerComponent>
	);
};

export default FreeVsProTab;
