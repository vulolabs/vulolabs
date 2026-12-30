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
}

interface Section {
	title: string;
	features: Feature[];
}
const sections: Section[] = [
	{
		title: __('Power your Moodle eLearning platform', 'moowoodle'),
		features: [
			{
				name: __('Connect Moodle with WordPress', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('WooCommerce course selling', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Course synchronization', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Course category synchronization', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('One-click enrollment', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Student enrollment management', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Moodle test connection', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Log viewer & debugging tools', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Course listing management', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Multilingual support', 'moowoodle'),
				free: true,
				pro: true,
			},
		],
	},
	{
		title: __('Manage courses with advanced controls', 'moowoodle'),
		features: [
			{
				name: __('Import courses as draft', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Course status control', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Course image synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Course group synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Automatically create new products', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Automatically update existing products', 'moowoodle'),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Synchronize users and access seamlessly', 'moowoodle'),
		features: [
			{
				name: __('Basic user synchronization', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Real-time user synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Bidirectional synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('User profile field mapping', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Existing user synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Single Sign-On (SSO)', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __(
					'Synced login/logout between Moodle & WordPress',
					'moowoodle'
				),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Sell courses your way', 'moowoodle'),
		features: [
			{
				name: __('Individual course enrollment', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Classroom / multi-seat enrollment', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Cohort enrollment', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Group enrollment via variations', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Course gifting', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Seat reassignment', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Bulk student enrollment', 'moowoodle'),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Manage IOMAD companies and departments', 'moowoodle'),
		features: [
			{
				name: __('IOMAD company and department synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Company licence synchronization', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('IOMAD company-to-product mapping', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Create and update products from company data', 'moowoodle'),
				free: false,
				pro: true,
			},
		],
	},
	{
		title: __('Flexible pricing and subscriptions', 'moowoodle'),
		features: [
			{
				name: __('One-time course purchase', 'moowoodle'),
				free: true,
				pro: true,
			},
			{
				name: __('Tiered course access', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Subscription-based courses', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Tiered subscription support', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Bundled courses', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Multiple pricing models', 'moowoodle'),
				free: false,
				pro: true,
			},
			{
				name: __('Course variations support', 'moowoodle'),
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
 * at the end, both opening the Pro popup (features, plans, buy) like every other upgrade button in MooWoodle.
 */
const FreeVsProTab: React.FC = () => {
	const lowestPrice = LICENSES[0]?.price;
	const upgradeLabels = { upgrade: __('Upgrade to Pro', 'moowoodle') };

	return (
		<ContainerComponent>
			<ColumnComponent>
				<ProPitchComponent
					variant="hero"
					productName={__('MooWoodle Pro', 'moowoodle')}
					headline={__(
						'Everything in Free, plus the tools to sell to groups, subscribers and classrooms',
						'moowoodle'
					)}
					intro={__(
						'Keep every course, product and enrollment you have today. Pro adds automation, Single Sign-On, IOMAD company and department management, and new ways to sell.',
						'moowoodle'
					)}
					price={
						lowestPrice &&
						sprintf(
							/* translators: %s: lowest Pro license price, e.g. $199. */
							__('Plans from %s', 'moowoodle'),
							lowestPrice
						)
					}
					guarantee={__('15-day money-back guarantee', 'moowoodle')}
					stats={[
						{
							label: __('Included in Free', 'moowoodle'),
							value: counts.free,
						},
						{
							label: __('More with Pro', 'moowoodle'),
							value: `+${counts.proOnly}`,
							highlight: true,
						},
					]}
					labels={upgradeLabels}
				/>

				<FeatureComparisonComponent
					sections={sections}
					title={__('Compare feature by feature', 'moowoodle')}
					description={__(
						'Pro includes every Free feature. Rows marked Pro only are what you unlock.',
						'moowoodle'
					)}
					labels={{
						feature: __('Feature', 'moowoodle'),
						free: __('Free', 'moowoodle'),
						pro: __('Pro', 'moowoodle'),
						proTag: __('Pro only', 'moowoodle'),
						included: __('Included', 'moowoodle'),
						notIncluded: __('Not included', 'moowoodle'),
						addedWithPro: (count) =>
							sprintf(
								/* translators: %d: number of features only in Pro. */
								__('+%d with Pro', 'moowoodle'),
								count
							),
					}}
				/>

				<ProPitchComponent
					variant="cta"
					headline={sprintf(
						/* translators: %d: number of features only in Pro. */
						__('Unlock all %d Pro features today', 'moowoodle'),
						counts.proOnly
					)}
					intro={__(
						'Every plan includes every Pro feature. Plans differ only in how many sites you activate.',
						'moowoodle'
					)}
					labels={upgradeLabels}
				/>
			</ColumnComponent>
		</ContainerComponent>
	);
};

export default FreeVsProTab;
