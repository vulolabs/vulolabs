/* global multivendorxAppLocalizer */
import type { ReactNode } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { ListGateComponent, ProFeature } from '@zyra/components';
import { useModules } from '@zyra/core';
import LockedPreview from './LockedPreview';

interface ListGateProps {
	/** The page (title, description, icon); the Pro card names it and the Pro popup lists it first. */
	feature: ProFeature;
	/** True for a table that comes with MultiVendorX Pro. */
	pro?: boolean;
	/** The module the table belongs to, if any: its id (as in Modules) and its name. */
	module?: { id: string; name: string };
	/** The table drawn with sample rows, shown dimmed behind every card. */
	sample: ReactNode;
	/** True when the site has no records of this kind yet (see useNoRecordsYet). */
	isEmpty: boolean;
	/** What the "none yet" card says, and the next steps it offers. */
	empty: {
		heading: string;
		description: string;
		actions: ReactNode;
		note: string;
	};
	/** The real table. */
	children: ReactNode;
}

/**
 * The states of a MultiVendorX list table: a Pro table without Pro, its module off, nothing yet, or the real table. The
 * states are drawn by zyra's ListGateComponent.
 *
 * A search or filter with no match is not "nothing yet": useNoRecordsYet only counts the plain first page.
 */
export function ListGate({ pro = false, module, ...rest }: ListGateProps) {
	const { modules } = useModules();
	const moduleOff = module && !modules.includes(module.id);

	return (
		<ListGateComponent
			{...rest}
			preview={LockedPreview}
			locked={pro && !multivendorxAppLocalizer.is_data_populated}
			moduleOff={
				moduleOff
					? {
							name: module.name,
							href: `${multivendorxAppLocalizer.admin_dashboard_url}#&tab=settings&subtab=modules&module=${module.id}`,
						}
					: undefined
			}
			labels={{
				moduleOffDescription: (name) =>
					sprintf(
						/* translators: %s: module name, e.g. "Marketplace Refund". */
						__(
							'This list belongs to the %s module, which is switched off. Turn it on under Modules.',
							'dc-woocommerce-multi-vendor'
						),
						name
					),
				turnOn: (name) =>
					sprintf(
						/* translators: %s: module name, e.g. "Marketplace Refund". */
						__('Turn on %s', 'dc-woocommerce-multi-vendor'),
						name
					),
				openModules: __('Open Modules', 'dc-woocommerce-multi-vendor'),
				moduleOffNote: __(
					'A preview with sample data. Your own records show here once the module is on.',
					'dc-woocommerce-multi-vendor'
				),
			}}
		/>
	);
}

export default ListGate;
