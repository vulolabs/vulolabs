/* global notifimaAppLocalizer */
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
import { PRO_FEATURES } from '../../services/pro';
import axios from 'axios';
import catalogx from '../../assets/images/catalogx.png';
import multivendorx from '../../assets/images/multivendorx.png';
import Insights from './Insights';
import {
	ACCOUNT_URL,
	CONSULTATION_URL,
	CONTACT_URL,
	DOCS_URL,
	UTM,
} from '../../services/links';

interface WPPlugin {
	plugin?: string;
	status?: string;
}

interface HelpLink {
	icon: string;
	title: string;
	desc: string;
	/** Absolute URL (opens in a new tab), or `#&tab=…` for a screen of this admin page. */
	link: string;
}

/** Learning Notifima on your own: the docs, the community forum and a call with the team. */
const LEARN: HelpLink[] = [
	{
		icon: 'knowledgebase',
		title: __('Documentation', 'woocommerce-product-stock-alert'),
		desc: __(
			'Guides for the subscription form, the emails and every setting.',
			'woocommerce-product-stock-alert'
		),
		link: DOCS_URL,
	},
	{
		icon: 'forum',
		title: __('Community forum', 'woocommerce-product-stock-alert'),
		desc: __(
			'Ask on WordPress.org and get answers from our team and other users.',
			'woocommerce-product-stock-alert'
		),
		link: 'https://wordpress.org/support/plugin/woocommerce-product-stock-alert/',
	},
	{
		icon: 'customer-support',
		title: __('Expert consultation', 'woocommerce-product-stock-alert'),
		desc: __(
			'Book a free call for advice tailored to your store.',
			'woocommerce-product-stock-alert'
		),
		link: CONSULTATION_URL,
	},
];

/** Most problems are an email that isn't sent or a form that doesn't show: the two screens that decide which. */
const TROUBLESHOOT: HelpLink[] = [
	{
		icon: 'mail',
		title: __('Check the back-in-stock email', 'woocommerce-product-stock-alert'),
		desc: __(
			'Make sure it is enabled in WooCommerce, and preview what subscribers receive.',
			'woocommerce-product-stock-alert'
		),
		link: `${notifimaAppLocalizer.admin_url}admin.php?page=wc-settings&tab=email`,
	},
	{
		icon: 'automation',
		title: __('Review who sees the form', 'woocommerce-product-stock-alert'),
		desc: __(
			'Guests or logged-in shoppers only, out-of-stock or backorder products too.',
			'woocommerce-product-stock-alert'
		),
		link: '#&tab=settings&subtab=automation',
	},
];

/** Ways to reach the team. Manage plan only applies once there is a plan. */
const CONTACT: HelpLink[] = [
	{
		icon: 'customer-support',
		title: __('Contact support', 'woocommerce-product-stock-alert'),
		desc: __(
			'Send our team a message and get a reply by email.',
			'woocommerce-product-stock-alert'
		),
		link: CONTACT_URL,
	},
	...(notifimaAppLocalizer.is_data_populated
		? [
				{
					icon: 'person',
					title: __('Manage plan', 'woocommerce-product-stock-alert'),
					desc: __(
						'Download Notifima Pro, manage license keys and renew.',
						'woocommerce-product-stock-alert'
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
			'woocommerce-product-stock-alert'
		),
		logo: catalogx,
		proUrl: `https://catalogx.com/pricing/?${UTM}`,
	},
	{
		slug: 'dc-woocommerce-multi-vendor',
		name: 'MultiVendorX',
		desc: __(
			'Let other sellers open stores on your WooCommerce site.',
			'woocommerce-product-stock-alert'
		),
		logo: multivendorx,
		proUrl: `https://multivendorx.com/pricing/?${UTM}`,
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

	const isPro = !!notifimaAppLocalizer.is_data_populated;

	useEffect(() => {
		axios
			.get(`${notifimaAppLocalizer.apiUrl}/wp/v2/plugins`, {
				headers: { 'X-WP-Nonce': notifimaAppLocalizer.nonce },
			})
			.then((response) => {
				const pluginList: WPPlugin[] = response.data;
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
			})
			.catch((error) => {
				console.error('Failed to fetch plugins:', error);
			});
	}, []);

	const installOrActivatePlugin = (slug: string) => {
		if (!slug) {
			return;
		}

		if (plugins.some((plugin) => plugin.plugin?.includes(slug))) {
			NoticeManager.add({
				uniqueKey: `notifima-plugin-redirect-${slug}`,
				title: __('Redirecting...', 'woocommerce-product-stock-alert'),
				message: __(
					'Plugin already installed. Redirecting to activate...',
					'woocommerce-product-stock-alert'
				),
				type: 'info',
				position: 'float',
			});

			window.open(
				`${notifimaAppLocalizer.admin_url}plugins.php?s=${slug}`,
				'_blank'
			);
			return;
		}

		// Hands off to WordPress's own Add Plugins screen rather than installing/activating
		// it ourselves via the REST API -- only the user's own click there, on WordPress's
		// native install/activate UI, may install or activate a plugin.
		window.open(
			`${notifimaAppLocalizer.admin_url}plugin-install.php?s=${slug}&tab=search&type=term`,
			'_blank'
		);
	};

	const proCard = isPro ? null : (
		<CardComponent
			title={__('Do more with Notifima Pro', 'woocommerce-product-stock-alert')}
			desc={__(
				'Cleaner waitlists, a full subscriber list, Mailchimp and an inventory manager, in the admin you already use.',
				'woocommerce-product-stock-alert'
			)}
			action={
				<span className="nf-dash-pro-cta">
					<span>
						{__('15-day money-back guarantee', 'woocommerce-product-stock-alert')}
					</span>
					<ButtonInput
						type="button"
						color="primary"
						onClick={() => setProPopupOpen(true)}
					>
						<i className="adminfont-pro-tag" aria-hidden="true" />
						{__('Upgrade to Pro', 'woocommerce-product-stock-alert')}
					</ButtonInput>
				</span>
			}
		>
			{/* The first six of the features the Pro popup lists, so the two never disagree. */}
			<FeatureHighlightListComponent
				className="nf-dash-pro-features"
				items={PRO_FEATURES.slice(0, 6).map((feature) => ({
					id: feature.title,
					icon: feature.icon,
					name: feature.title,
					desc: feature.description,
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
			title={__('Learn Notifima', 'woocommerce-product-stock-alert')}
			desc={__('Guides, the community and our team', 'woocommerce-product-stock-alert')}
		>
			<LinkRowListComponent
					items={LEARN}
					externalLabel={__('(opens in a new tab)', 'woocommerce-product-stock-alert')}
				/>
		</CardComponent>
	);

	// Help & Support links (`#&tab=dashboard&view=help-support`, from the header search) scroll to this card.
	const helpCard = (
		<CardComponent
			id="notifima-help-support"
			title={__('Help & Support', 'woocommerce-product-stock-alert')}
			desc={__(
				'Most problems are an email that isn’t sent or a form that doesn’t show. Still stuck? We are a message away.',
				'woocommerce-product-stock-alert'
			)}
		>
			<div className="nf-dash-help-groups">
				<section>
					<h3>{__('Troubleshoot first', 'woocommerce-product-stock-alert')}</h3>
					<LinkRowListComponent
					items={TROUBLESHOOT}
					externalLabel={__('(opens in a new tab)', 'woocommerce-product-stock-alert')}
				/>
				</section>
				<section>
					<h3>{__('Talk to our team', 'woocommerce-product-stock-alert')}</h3>
					<LinkRowListComponent
					items={CONTACT}
					externalLabel={__('(opens in a new tab)', 'woocommerce-product-stock-alert')}
				/>
				</section>
			</div>
		</CardComponent>
	);

	const teamCard = (
		<CardComponent
			title={__('More from the Notifima team', 'woocommerce-product-stock-alert')}
			desc={__('Free plugins for your WooCommerce store', 'woocommerce-product-stock-alert')}
		>
			<CompanionPluginListComponent
					items={COMPANION_PLUGINS.map((companion) => ({
						...companion,
						active: !!pluginStatus[companion.slug],
					}))}
					onInstall={installOrActivatePlugin}
					labels={{
						active: __('Active', 'woocommerce-product-stock-alert'),
						free: __('Free', 'woocommerce-product-stock-alert'),
						install: __('Install', 'woocommerce-product-stock-alert'),
						getPro: (name) =>
							sprintf(
								/* translators: %s: plugin name. */
								__('Get %s Pro', 'woocommerce-product-stock-alert'),
								name
							),
						opensInNewTab: __('(opens in a new tab)', 'woocommerce-product-stock-alert'),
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
