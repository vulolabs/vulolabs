/* global moowoodleAppLocalizer */
import React, { useEffect, useState } from 'react';
import {
	CardComponent,
	NoticeManager,
	PopupComponent,
	LinkRowListComponent,
	CompanionPluginListComponent,
	FeatureHighlightListComponent,
	ProPopupComponent,
	ButtonInput,
} from '@zyra/components';
import { __, sprintf } from '@wordpress/i18n';
import { getApiResponse } from '@zyra/core';
import catalogx from '../../assets/images/catalogx.png';
import notifima from '../../assets/images/notifima.png';
import Insights from './Insights';
import { ACCOUNT_URL, CONTACT_URL, DOCS_URL, UTM } from '../../services/links';

interface WPPlugin {
	plugin?: string;
	status?: string;
}

/** The Pro features the dashboard's Pro panel lists (free sites only). */
const PRO_FEATURES = [
	{
		icon: 'single-sign-on',
		title: __('Single Sign-On', 'moowoodle'),
		desc: __(
			'Students open Moodle™ courses straight from WordPress, without a second login.',
			'moowoodle'
		),
	},
	{
		icon: 'cohort',
		title: __('Cohort enrollment', 'moowoodle'),
		desc: __(
			'Sell a Moodle™ cohort as one product and enroll the whole group at once.',
			'moowoodle'
		),
	},
	{
		icon: 'classroom-enrollment',
		title: __('Classroom seats', 'moowoodle'),
		desc: __(
			'Teams and schools buy several seats and assign them to their learners.',
			'moowoodle'
		),
	},
	{
		icon: 'gift-a-course',
		title: __('Gift a course', 'moowoodle'),
		desc: __(
			'Customers buy a course for someone else, right at checkout.',
			'moowoodle'
		),
	},
	{
		icon: 'subscription-courses',
		title: __('Subscription courses', 'moowoodle'),
		desc: __(
			'Sell access on a recurring plan instead of a one-off price.',
			'moowoodle'
		),
	},
	{
		icon: 'bulk-course-sync',
		title: __('Automatic sync', 'moowoodle'),
		desc: __(
			'Courses, cohorts and users stay in step with Moodle™ on a schedule.',
			'moowoodle'
		),
	},
];

interface HelpLink {
	icon: string;
	title: string;
	desc: string;
	/** Absolute URL (opens in a new tab), or `#&tab=…` for a screen of this admin page. */
	link: string;
}

/** Learning MooWoodle on your own: the docs, the videos and the community forum. */
const LEARN: HelpLink[] = [
	{
		icon: 'knowledgebase',
		title: __('Documentation', 'moowoodle'),
		desc: __(
			'Guides for connecting Moodle™, syncing courses and selling them.',
			'moowoodle'
		),
		link: DOCS_URL,
	},
	{
		icon: 'youtube',
		title: __('Video tutorials', 'moowoodle'),
		desc: __(
			'Watch the setup, from the Moodle™ token to the first enrollment.',
			'moowoodle'
		),
		link: 'https://www.youtube.com/@dualcube_official/?utm_source=wpadmin&utm_medium=pluginsettings&utm_campaign=moowoodle',
	},
	{
		icon: 'forum',
		title: __('Community forum', 'moowoodle'),
		desc: __(
			'Ask on WordPress.org and get answers from our team and other users.',
			'moowoodle'
		),
		link: 'https://wordpress.org/support/plugin/moowoodle/',
	},
];

/** Most problems are a broken connection or a failed sync: the two screens that show which. */
const TROUBLESHOOT: HelpLink[] = [
	{
		icon: 'centralized-connections',
		title: __('Test the Moodle™ connection', 'moowoodle'),
		desc: __(
			'Checks the site URL, the token and each web service function MooWoodle needs.',
			'moowoodle'
		),
		link: '#&tab=settings&subtab=connection-access',
	},
	{
		icon: 'report',
		title: __('Check the logs', 'moowoodle'),
		desc: __(
			'Every request to Moodle™ and its error. Attach them when you contact support.',
			'moowoodle'
		),
		link: '#&tab=settings&subtab=logs',
	},
];

/** Ways to reach the team. Manage plan only applies once there is a plan. */
const CONTACT: HelpLink[] = [
	{
		icon: 'customer-support',
		title: __('Contact support', 'moowoodle'),
		desc: __(
			'Send our team a ticket and get a reply by email.',
			'moowoodle'
		),
		link: CONTACT_URL,
	},
	{
		icon: 'coding',
		title: __('Custom development', 'moowoodle'),
		desc: __(
			'We build tailored features for eLearning sites.',
			'moowoodle'
		),
		link: `https://dualcube.com/custom-development/?${UTM}`,
	},
	...(moowoodleAppLocalizer.is_data_populated
		? [
				{
					icon: 'person',
					title: __('Manage plan', 'moowoodle'),
					desc: __(
						'Download MooWoodle Pro, manage license keys and renew.',
						'moowoodle'
					),
					link: ACCOUNT_URL,
				},
			]
		: []),
];

/** The team's other WooCommerce plugins: the wordpress.org slug decides installed/active, the Pro link replaces Install once active. */
const COMPANION_PLUGINS = [
	{
		slug: 'woocommerce-catalog-enquiry',
		name: 'CatalogX',
		desc: __(
			'Turn your store into a catalog with enquiry-based sales.',
			'moowoodle'
		),
		logo: catalogx,
		proUrl: `https://catalogx.com/pricing/?${UTM}`,
	},
	{
		slug: 'woocommerce-product-stock-alert',
		name: 'Notifima',
		desc: __(
			'Back-in-stock alerts and wishlists for WooCommerce.',
			'moowoodle'
		),
		logo: notifima,
		proUrl: `https://notifima.com/pricing/?${UTM}`,
	},
];

/**
 * The Overview tab: builds the Learn, Help & Support, companion-plugin and (free sites) Pro cards, and hands them to
 * Insights.tsx, which places them around the setup card or the figures.
 */
const DashboardTab: React.FC<object> = () => {
	const [pluginStatus, setPluginStatus] = useState<Record<string, boolean>>(
		{}
	);
	const [plugins, setPlugins] = useState<WPPlugin[]>([]);
	const [proPopupOpen, setProPopupOpen] = useState(false);

	const isPro = !!moowoodleAppLocalizer.is_data_populated;

	useEffect(() => {
		getApiResponse<WPPlugin[]>(
			`${moowoodleAppLocalizer.apiUrl}/wp/v2/plugins`,
			{ headers: { 'X-WP-Nonce': moowoodleAppLocalizer.nonce } }
		).then((pluginList) => {
			if (!pluginList) {
				return;
			}

			const statusMap: Record<string, boolean> = {};

			COMPANION_PLUGINS.forEach(({ slug }) => {
				statusMap[slug] = pluginList.some(
					(plugin) =>
						!!plugin.plugin?.includes(slug) &&
						'active' === plugin.status
				);
			});

			setPlugins(pluginList);
			setPluginStatus(statusMap);
		});
	}, []);

	const installOrActivatePlugin = (slug: string) => {
		if (!slug) {
			return;
		}

		if (plugins.some((plugin) => plugin.plugin?.includes(slug))) {
			NoticeManager.add({
				title: __('Redirecting...', 'moowoodle'),
				message: __(
					'Plugin already installed. Redirecting to activate...',
					'moowoodle'
				),
				type: 'info',
				position: 'float',
			});

			window.open(
				`${moowoodleAppLocalizer.admin_url}plugins.php?s=${slug}`,
				'_blank'
			);
			return;
		}

		// Hands off to WordPress's own Add Plugins screen rather than installing/activating
		// it ourselves via the REST API -- only the user's own click there, on WordPress's
		// native install/activate UI, may install or activate a plugin.
		window.open(
			`${moowoodleAppLocalizer.admin_url}plugin-install.php?s=${slug}&tab=search&type=term`,
			'_blank'
		);
	};

	const proCard = isPro ? null : (
		<CardComponent
			title={__('Do more with MooWoodle Pro', 'moowoodle')}
			desc={__(
				'Group and classroom sales, single sign-on, gifting and subscriptions, in the admin you already use.',
				'moowoodle'
			)}
			action={
				<span className="mw-dash-pro-cta">
					<span>
						{__('15-day money-back guarantee', 'moowoodle')}
					</span>
					<ButtonInput
						type="button"
						color="primary"
						onClick={() => setProPopupOpen(true)}
					>
						<i className="adminfont-pro-tag" aria-hidden="true" />
						{__('Upgrade to Pro', 'moowoodle')}
					</ButtonInput>
				</span>
			}
		>
			<FeatureHighlightListComponent
				className="mw-dash-pro-features"
				items={PRO_FEATURES.map((feature) => ({
					id: feature.title,
					icon: feature.icon,
					name: feature.title,
					desc: feature.desc,
				}))}
			/>
			{proPopupOpen && (
				<PopupComponent
					position="lightbox"
					open
					onClose={() => setProPopupOpen(false)}
					width={46}
					height="auto"
				>
					<ProPopupComponent />
				</PopupComponent>
			)}
		</CardComponent>
	);

	const learnCard = (
		<CardComponent
			title={__('Learn MooWoodle', 'moowoodle')}
			desc={__('Guides, videos and the community', 'moowoodle')}
		>
			<LinkRowListComponent
				items={LEARN}
				externalLabel={__('(opens in a new tab)', 'moowoodle')}
			/>
		</CardComponent>
	);

	// Old Help & Support links (`#&tab=dashboard&view=help-support`) scroll to this card.
	const helpCard = (
		<CardComponent
			id="moowoodle-help-support"
			title={__('Help & Support', 'moowoodle')}
			desc={__(
				'Most problems are a broken connection or a failed sync. Still stuck? We are a message away.',
				'moowoodle'
			)}
		>
			<div className="mw-dash-help-groups">
				<section>
					<h3>{__('Troubleshoot first', 'moowoodle')}</h3>
					<LinkRowListComponent
						items={TROUBLESHOOT}
						externalLabel={__('(opens in a new tab)', 'moowoodle')}
					/>
				</section>
				<section>
					<h3>{__('Talk to our team', 'moowoodle')}</h3>
					<LinkRowListComponent
						items={CONTACT}
						externalLabel={__('(opens in a new tab)', 'moowoodle')}
					/>
				</section>
			</div>
		</CardComponent>
	);

	const teamCard = (
		<CardComponent
			title={__('More from the MooWoodle team', 'moowoodle')}
			desc={__('Free plugins for your WooCommerce store', 'moowoodle')}
		>
			<CompanionPluginListComponent
					items={COMPANION_PLUGINS.map((companion) => ({
						...companion,
						active: !!pluginStatus[companion.slug],
					}))}
					onInstall={installOrActivatePlugin}
					labels={{
						active: __('Active', 'moowoodle'),
						free: __('Free', 'moowoodle'),
						install: __('Install', 'moowoodle'),
						getPro: (name) =>
							sprintf(
								/* translators: %s: plugin name. */
								__('Get %s Pro', 'moowoodle'),
								name
							),
						opensInNewTab: __('(opens in a new tab)', 'moowoodle'),
					}}
				/>
		</CardComponent>
	);

	// Insights decides where these sit: beside the setup card on a new site, under the figures once there are some.
	return (
		<Insights
			pro={proCard}
			learn={learnCard}
			help={helpCard}
			team={teamCard}
		/>
	);
};

export default DashboardTab;
