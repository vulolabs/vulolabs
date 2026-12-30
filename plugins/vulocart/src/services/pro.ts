/* global vulocartLocalizer */
import { __, sprintf } from '@wordpress/i18n';
import type { ProConfig, ProFeature } from '@zyra/core';
import MODULES_CATALOG, {
	isModuleCatalogEntry,
	moduleCardId,
} from '../components/Modules';

/**
 * Known acronym module ids get their real casing ("MCP", "AI") instead
 * of the generic capitalize-each-word fallback, which would otherwise
 * read "Mcp"/"Ai" - everything else falls back to that generic rule.
 */
const ACRONYM_LABELS: Record<string, string> = {
	mcp: 'MCP',
	ai: 'AI',
};

/**
 * The popup header icon is `adminfont-${moduleName}`. That works for module ids that are also an icon name, but 'mcp'
 * has no matching glyph in zyra's icon set (`ai` does), so it is overridden here instead of renaming the module id.
 */
const ICON_OVERRIDES: Record<string, string> = {
	mcp: 'centralized-connections',
};

const CATALOG_BY_ID = new Map(
	MODULES_CATALOG.modules
		.filter(isModuleCatalogEntry)
		.map((module) => [module.id, module])
);

const firstSentence = (text: string) =>
	`${text.split('. ')[0].replace(/\.$/, '')}.`;

/** What the Pro popup lists: every module that ships in vulocart-pro, in the order the Modules screen shows them. */
export const PRO_FEATURES: ProFeature[] = MODULES_CATALOG.modules
	.filter(isModuleCatalogEntry)
	.filter((module) => module.proModule)
	.map((module) => ({
		title: module.name,
		description: firstSentence(module.desc),
		icon: module.icon ?? module.id,
	}));

/** What zyra's ProPopupComponent shows for this plugin. A function, as the localizer is read when it is called. */
export const getProConfig = (): ProConfig => ({
	features: PRO_FEATURES,
	// The name and icon Settings → Modules shows, so the popup and the card always agree.
	getModule: (id) => ({
		name: CATALOG_BY_ID.get(moduleCardId(id))?.name ?? ACRONYM_LABELS[id],
		icon: ICON_OVERRIDES[id] ?? CATALOG_BY_ID.get(id)?.icon,
	}),
	modulesUrl: (id) =>
		`${vulocartLocalizer.adminUrl}admin.php?page=vulocart#&tab=settings&subtab=modules&module=${id}`,
	pluginsUrl: `${vulocartLocalizer.adminUrl.replace(/admin\.php.*/, '')}plugins.php`,
	labels: {
		pill: __('VuloCart Pro', 'vulocart'),
		title: __('Unlock the full VuloCart toolkit', 'vulocart'),
		description: __(
			'Subscriptions, coupons, inventory, workflows, AI tools and more, in the admin you already use.',
			'vulocart'
		),
		/* translators: %s: feature name, e.g. "Coupons". */
		included: (feature) =>
			sprintf(__('%s is included', 'vulocart'), feature),
		everything: __('Everything in Pro', 'vulocart'),
		upgrade: __('Upgrade to Pro', 'vulocart'),
		footnote: __(
			'Your free features keep working as they are.',
			'vulocart'
		),
		/* translators: %s: Module name. */
		moduleTitle: (name) => sprintf(__('Activate %s', 'vulocart'), name),
		/* translators: %s: Module name. */
		moduleDescription: (name) =>
			sprintf(
				__(
					'This feature is currently unavailable. To activate it, please enable the %s module.',
					'vulocart'
				),
				name
			),
		openModules: __('Enable Now', 'vulocart'),
		/* translators: %s: Plugin name. */
		pluginTitle: (name) =>
			sprintf(__('Plugin required: %s', 'vulocart'), name),
		/* translators: %s: Plugin name. */
		pluginDescription: (name) =>
			sprintf(
				__(
					'This feature requires the "%s" plugin to be active.',
					'vulocart'
				),
				name
			),
		getPlugin: __('Manage plugins', 'vulocart'),
		managePlugins: __('Manage plugins', 'vulocart'),
	},
});
