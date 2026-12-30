/* global multivendorxAppLocalizer */
import React, { useEffect, useState } from 'react';
import {
	CardComponent,
	ModuleGridComponent,
	NoticeManager,
	LinkRowListComponent,
	CompanionPluginListComponent,
	FeatureHighlightListComponent,
	ProPopupDialog,
	ProPopupComponent,
	ButtonInput,
} from '@zyra/components';
import { __, sprintf } from '@wordpress/i18n';
import axios from 'axios';
import catalogxIcon from '../../assets/images/catalogx.png';
import notifimaIcon from '../../assets/images/brand-icon.png';
import { MODULE_GRID_LABELS } from '../Modules/Modules';
import { getModuleData } from '../../services/templateService';
import Insights, { MarketplaceStage } from './Insights';
import { PRO_FEATURES } from '../../services/proFeatures';
import {
	COMMUNITY_URL,
	DISCORD_URL,
	DOCS_URL,
	EXPERTS_URL,
	FACEBOOK_URL,
	FAQS_URL,
	LIVE_CHAT_URL,
	SUPPORT_URL,
	UTM,
	WPORG_FORUM_URL,
	YOUTUBE_URL,
} from '../../services/links';

interface WPPlugin {
	plugin?: string;
	status?: string;
}

interface HelpLink {
	icon: string;
	title: string;
	desc: string;
	/** Absolute URL (opens in a new tab), `#&tab=…` for a screen of this admin page, or a wp-admin page. */
	link: string;
}

/** Learning MultiVendorX on your own: the docs, the setup wizard and the communities. */
const LEARN: HelpLink[] = [
	{
		icon: 'knowledgebase',
		title: __('Documentation', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Step-by-step guides to set up and run your marketplace.',
			'dc-woocommerce-multi-vendor'
		),
		link: DOCS_URL,
	},
	{
		icon: 'faq',
		title: __('FAQs', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Quick answers to the questions marketplace owners ask most.',
			'dc-woocommerce-multi-vendor'
		),
		link: FAQS_URL,
	},
	{
		icon: 'youtube',
		title: __('Video tutorials', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Watch setup, store management and payments explained on YouTube.',
			'dc-woocommerce-multi-vendor'
		),
		link: YOUTUBE_URL,
	},
	{
		icon: 'tools',
		title: __('Setup wizard', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Walk through the main choices again, one screen at a time.',
			'dc-woocommerce-multi-vendor'
		),
		link: `${multivendorxAppLocalizer.admin_url}admin.php?page=multivendorx-setup`,
	},
	{
		icon: 'global-community',
		title: __('Developer community', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Talk to our team and other builders on Discord.',
			'dc-woocommerce-multi-vendor'
		),
		link: DISCORD_URL,
	},
	{
		icon: 'user-circle',
		title: __('Facebook group', 'dc-woocommerce-multi-vendor'),
		desc: __('Share tips with other marketplace owners.', 'dc-woocommerce-multi-vendor'),
		link: FACEBOOK_URL,
	},
];

/** Most problems are a switched-off module or a missing store capability: the screens that show which. */
const TROUBLESHOOT: HelpLink[] = [
	{
		icon: 'module',
		title: __('Check which modules are on', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'A feature and its settings only appear once its module is switched on.',
			'dc-woocommerce-multi-vendor'
		),
		link: '#&tab=settings&subtab=modules',
	},
	{
		icon: 'wholesale',
		title: __('Review store permissions', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'A store missing a menu or an action is often a capability its role doesn’t have.',
			'dc-woocommerce-multi-vendor'
		),
		link: '#&tab=settings&subtab=store-permissions',
	},
	{
		icon: 'report',
		title: __('Check the log', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Errors MultiVendorX recorded. Attach them when you contact support.',
			'dc-woocommerce-multi-vendor'
		),
		link: '#&tab=settings&subtab=log',
	},
];

/** Ways to reach the team. */
const CONTACT: HelpLink[] = [
	{
		icon: 'customer-support',
		title: __('Support forum', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Ask our team and get an answer in the forum.',
			'dc-woocommerce-multi-vendor'
		),
		link: SUPPORT_URL,
	},
	{
		icon: 'live-chat',
		title: __('Live chat', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Chat with our team for setup and troubleshooting help.',
			'dc-woocommerce-multi-vendor'
		),
		link: LIVE_CHAT_URL,
	},
	{
		icon: 'wordpress',
		title: __('WordPress.org forum', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Ask in the free plugin’s public support forum.',
			'dc-woocommerce-multi-vendor'
		),
		link: WPORG_FORUM_URL,
	},
	{
		icon: 'preview',
		title: __('Expert consultation', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'Book our marketplace specialists for setup advice or a custom feature.',
			'dc-woocommerce-multi-vendor'
		),
		link: EXPERTS_URL,
	},
	{
		icon: 'global-community',
		title: __('Community', 'dc-woocommerce-multi-vendor'),
		desc: __(
			'See how other marketplace owners set things up.',
			'dc-woocommerce-multi-vendor'
		),
		link: COMMUNITY_URL,
	},
];

/** The team's other WooCommerce plugins: the wordpress.org slug decides installed/active, the Pro link replaces Install once active. */
const COMPANION_PLUGINS = [
	{
		slug: 'woocommerce-catalog-enquiry',
		name: 'CatalogX',
		desc: __(
			'Turn your store into a product catalog with enquiry-based sales.',
			'dc-woocommerce-multi-vendor'
		),
		logo: catalogxIcon,
		proUrl: `https://catalogx.com/pricing/?${UTM}`,
	},
	{
		slug: 'woocommerce-product-stock-alert',
		name: 'Notifima',
		desc: __(
			'Back-in-stock alerts and wishlists for WooCommerce.',
			'dc-woocommerce-multi-vendor'
		),
		logo: notifimaIcon,
		proUrl: `https://notifima.com/pricing/?${UTM}`,
	},
];

/**
 * The Overview tab: builds the Learn, Help & Support, companion-plugin and (free sites) Pro cards, and hands them to
 * Insights.tsx, which places them around the setup card or the figures.
 */
interface DashboardTabProps {
	/** The reporting period in days (the switch beside the tabs). */
	days: number;
	/** Told the marketplace's stage once the figures load (see AdminDashboard's welcome block). */
	onStage?: (stage: MarketplaceStage) => void;
}

const DashboardTab: React.FC<DashboardTabProps> = ({ days, onStage }) => {
	const [pluginStatus, setPluginStatus] = useState<Record<string, boolean>>(
		{}
	);
	const [plugins, setPlugins] = useState<WPPlugin[]>([]);
	const [proPopupOpen, setProPopupOpen] = useState(false);

	const isPro = !!multivendorxAppLocalizer.is_data_populated;

	useEffect(() => {
		axios
			.get(`${multivendorxAppLocalizer.apiUrl}/wp/v2/plugins`, {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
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
				title: __('Redirecting...', 'dc-woocommerce-multi-vendor'),
				message: __(
					'Plugin already installed. Redirecting to activate...',
					'dc-woocommerce-multi-vendor'
				),
				type: 'info',
				position: 'float',
			});

			window.open(
				`${multivendorxAppLocalizer.admin_url}plugins.php?s=${slug}`,
				'_blank'
			);
			return;
		}

		window.open(
			`${multivendorxAppLocalizer.admin_url}plugin-install.php?s=${slug}&tab=search&type=term`,
			'_blank'
		);
	};

	const proCard = isPro ? null : (
		<CardComponent
			title={__('Do more with MultiVendorX Pro', 'dc-woocommerce-multi-vendor')}
			desc={__(
				'Memberships, verified stores, bookings and subscriptions, in the admin you already use.',
				'dc-woocommerce-multi-vendor'
			)}
			action={
				<span className="mvx-dash-pro-cta">
					<span>{__('Starting at $299/year', 'dc-woocommerce-multi-vendor')}</span>
					<ButtonInput
						type="button"
						color="primary"
						onClick={() => setProPopupOpen(true)}
					>
						<i className="adminfont-pro-tag" aria-hidden="true" />
						{__('Upgrade to Pro', 'dc-woocommerce-multi-vendor')}
					</ButtonInput>
				</span>
			}
		>
			<FeatureHighlightListComponent
				className="mvx-dash-pro-features"
				items={PRO_FEATURES.map((feature) => ({
					id: feature.title,
					icon: feature.icon,
					name: feature.title,
					desc: feature.description,
				}))}
			/>
			{proPopupOpen && (
				<ProPopupDialog onClose={() => setProPopupOpen(false)} />
			)}
		</CardComponent>
	);

	// Learning, troubleshooting and the team in one card, three columns of the same rows. Links to
	// `#&tab=dashboard&view=help-support` scroll to it.
	const helpCard = (
		<CardComponent
			id="multivendorx-help-support"
			title={__('Help & resources', 'dc-woocommerce-multi-vendor')}
			desc={__(
				'Learn MultiVendorX, check the usual causes when something is missing, or ask us.',
				'dc-woocommerce-multi-vendor'
			)}
		>
			<div className="mvx-dash-help-groups">
				<section>
					<h3>{__('Learn', 'dc-woocommerce-multi-vendor')}</h3>
					<LinkRowListComponent
					items={LEARN}
					externalLabel={__('(opens in a new tab)', 'dc-woocommerce-multi-vendor')}
					isExternal={(link) => /^https?:\/\//.test(link)}
				/>
				</section>
				<section>
					<h3>{__('Troubleshoot first', 'dc-woocommerce-multi-vendor')}</h3>
					<LinkRowListComponent
					items={TROUBLESHOOT}
					externalLabel={__('(opens in a new tab)', 'dc-woocommerce-multi-vendor')}
					isExternal={(link) => /^https?:\/\//.test(link)}
				/>
				</section>
				<section>
					<h3>{__('Talk to our team', 'dc-woocommerce-multi-vendor')}</h3>
					<LinkRowListComponent
					items={CONTACT}
					externalLabel={__('(opens in a new tab)', 'dc-woocommerce-multi-vendor')}
					isExternal={(link) => /^https?:\/\//.test(link)}
				/>
				</section>
			</div>
		</CardComponent>
	);

	const teamCard = (
		<CardComponent
			title={__('More from the MultiVendorX team', 'dc-woocommerce-multi-vendor')}
			desc={__('Free plugins for your WooCommerce store', 'dc-woocommerce-multi-vendor')}
		>
			<CompanionPluginListComponent
					items={COMPANION_PLUGINS.map((companion) => ({
						...companion,
						active: !!pluginStatus[companion.slug],
					}))}
					onInstall={installOrActivatePlugin}
					labels={{
						active: __('Active', 'dc-woocommerce-multi-vendor'),
						free: __('Free', 'dc-woocommerce-multi-vendor'),
						install: __('Install', 'dc-woocommerce-multi-vendor'),
						getPro: (name) =>
							sprintf(
								/* translators: %s: plugin name. */
								__('Get %s Pro', 'dc-woocommerce-multi-vendor'),
								name
							),
						opensInNewTab: __('(opens in a new tab)', 'dc-woocommerce-multi-vendor'),
					}}
				/>
		</CardComponent>
	);

	// The most-used modules as quick switches (the ones marked `miniModule` in Modules/index.ts); every module is
	// under Settings → Modules.
	const modulesCard = (
		<CardComponent
			title={__('Modules', 'dc-woocommerce-multi-vendor')}
			desc={__(
				'Switch the features your marketplace uses on and off.',
				'dc-woocommerce-multi-vendor'
			)}
			link={{
				label: __('View all', 'dc-woocommerce-multi-vendor'),
				href: '#&tab=settings&subtab=modules',
			}}
		>
			<ModuleGridComponent
				modulesArray={getModuleData()}
				apiLink="modules"
				pluginName="multivendorx"
				proPopupContent={ProPopupComponent}
				labels={MODULE_GRID_LABELS}
				variant="mini-module"
			/>
		</CardComponent>
	);

	// Insights decides where these sit: beside the setup card on a new site, under the figures once there are some.
	return (
		<Insights
			days={days}
			onStage={onStage}
			modules={modulesCard}
			pro={proCard}
			help={helpCard}
			team={teamCard}
		/>
	);
};

export default DashboardTab;
