/* global catalogxAppLocalizer */
import type { ReactNode } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { ListGateComponent, ProFeature } from '@zyra/components';
import LockedPreview from './LockedPreview';

interface ListGateProps {
	/** The page (title, description, icon); the Pro card names it and the Pro popup lists it first. */
	feature: ProFeature;
	/** The module the page belongs to: its id (as in `catalogxAppLocalizer.active_modules`) and its name. */
	module: { id: string; name: string };
	/** The page drawn with sample rows, shown dimmed behind every card. */
	sample: ReactNode;
	/** True when the module is on but the site has no records of this kind yet (see useNoRecordsYet). */
	isEmpty: boolean;
	/** What the "none yet" card says, and the next steps it offers. */
	empty: {
		heading: string;
		description: string;
		actions: ReactNode;
		note: string;
	};
	/** The real page. */
	children: ReactNode;
}

/**
 * The four states of a CatalogX Pro list screen (Quotation Requests, Wholesale Users, Rules, Enquiry Messages): without
 * Pro, module off, nothing yet, or the real page. The states are drawn by zyra's ListGateComponent.
 */
export function ListGate({ module, ...rest }: ListGateProps) {
	const moduleOn = (catalogxAppLocalizer.active_modules ?? []).includes(
		module.id
	);

	return (
		<ListGateComponent
			{...rest}
			preview={LockedPreview}
			locked={!catalogxAppLocalizer.is_data_populated}
			moduleOff={
				moduleOn
					? undefined
					: {
							name: module.name,
							href: `#&tab=settings&subtab=modules&module=${module.id}`,
						}
			}
			labels={{
				moduleOffDescription: (name) =>
					sprintf(
						/* translators: %s: module name, e.g. "Wholesale". */
						__(
							'This page belongs to the %s module, which is switched off. Turn it on under Settings → Modules.',
							'woocommerce-catalog-enquiry'
						),
						name
					),
				turnOn: (name) =>
					sprintf(
						/* translators: %s: module name, e.g. "Wholesale". */
						__('Turn on %s', 'woocommerce-catalog-enquiry'),
						name
					),
				openModules: __('Open Modules', 'woocommerce-catalog-enquiry'),
				moduleOffNote: __(
					'A preview with sample data. Your own records show here once the module is on.',
					'woocommerce-catalog-enquiry'
				),
			}}
		/>
	);
}

export default ListGate;
