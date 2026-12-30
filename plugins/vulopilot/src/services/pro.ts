/* global vulopilotAppLocalizer */
import { __, _n, sprintf } from '@wordpress/i18n';
import type { ProConfig, ProFeature } from '@zyra/core';
import MODULES_CATALOG, { isModuleCatalogEntry } from '../components/Modules';

/** Module catalog keyed by id for lookup below. */
const MODULE_CATALOG_BY_ID = new Map(
	MODULES_CATALOG.modules
		.filter(isModuleCatalogEntry)
		.map((module) => [module.id, module])
);

/** Icons for backend modules with no catalog entry. */
const CARDLESS_MODULE_ICONS: Record<string, string> = {
	'one-click-fix': 'tools',
	'copilot-chat': 'ai',
};

const resolveModuleIcon = (moduleId: string): string =>
	MODULE_CATALOG_BY_ID.get(moduleId)?.icon ??
	CARDLESS_MODULE_ICONS[moduleId] ??
	moduleId;

/** What Pro adds: every module the catalog gives a popup line, then Advanced Reports (no catalog card). */
export const PRO_FEATURES: ProFeature[] = [
	...MODULES_CATALOG.modules
		.filter(isModuleCatalogEntry)
		.filter((module) => module.popupTitle)
		.map((module) => ({
			icon: resolveModuleIcon(module.id),
			title: module.name,
			benefit: module.popupTitle as string,
			description: module.popupDesc ?? '',
		})),
	{
		icon: 'report',
		title: __('Advanced Reports', 'vulopilot'),
		benefit: __('See what’s actually improving', 'vulopilot'),
		description: __(
			'Bring your results together to track progress, spot changes, and share clear reports with your team or clients.',
			'vulopilot'
		),
	},
];

/** The three reasons people upgrade, shown first. */
const PRO_HIGHLIGHTS = [
	__('Fix issues in bulk with AI', 'vulopilot'),
	__('Daily score history and reports', 'vulopilot'),
	__('Custom and AI automations', 'vulopilot'),
];

/** What zyra's ProPopupComponent shows for this plugin. A function, as the localizer is read when it is called. */
export const getProConfig = (): ProConfig => ({
	features: PRO_FEATURES,
	highlights: PRO_HIGHLIGHTS,
	getModule: (id) => ({
		name: MODULE_CATALOG_BY_ID.get(id)?.name,
		icon: resolveModuleIcon(id),
	}),
	pluginsUrl: `${vulopilotAppLocalizer.admin_url.replace(/admin\.php.*/, '')}plugins.php`,
	labels: {
		pill: __('VuloPilot Pro', 'vulopilot'),
		title: __('Unlock the full VuloPilot toolkit', 'vulopilot'),
		description: __(
			'Automate recurring checks, fix issues at scale, track progress over time, and uncover opportunities across SEO, AI search, performance, security, and WooCommerce.',
			'vulopilot'
		),
		/* translators: %s: feature name, e.g. "Health trend". */
		included: (feature) =>
			sprintf(__('%s is included', 'vulopilot'), feature),
		everything: __('Everything in Pro', 'vulopilot'),
		/* translators: %d: number of Pro features. */
		count: (total) =>
			sprintf(_n('%d feature', '%d features', total, 'vulopilot'), total),
		upgrade: __('Upgrade to Pro', 'vulopilot'),
		footnote: __(
			'Your free features, settings and data stay exactly as they are.',
			'vulopilot'
		),
		/* translators: %s: module display name. */
		moduleTitle: (name) => sprintf(__('Turn on %s', 'vulopilot'), name),
		/* translators: %s: Module name. */
		moduleDescription: (name) =>
			sprintf(
				__(
					'This feature is part of the %s module, which is switched off. Turn it on in Modules to use it.',
					'vulopilot'
				),
				name
			),
		openModules: __('Turn it on', 'vulopilot'),
		/* translators: %s: Plugin name. */
		pluginTitle: (name) =>
			sprintf(__('%s is needed for this', 'vulopilot'), name),
		/* translators: %s: name of the required plugin. */
		pluginDescription: (name) =>
			sprintf(
				__(
					'Install and activate "%s", then come back. VuloPilot picks it up straight away.',
					'vulopilot'
				),
				name
			),
		getPlugin: __('Go to Plugins', 'vulopilot'),
		managePlugins: __('Go to Plugins', 'vulopilot'),
	},
});
