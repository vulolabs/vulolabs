/* global vulocartLocalizer */
import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { DummyDataComponent, type ProFeature } from '@zyra/components';
import './pro-sample.scss';

interface ProSampleProps {
	/** What the section would show with Pro: made-up content in the real screen's shape. */
	children: ReactNode;
	/** The feature this section is; the Pro popup lists it first. */
	feature: ProFeature;
	/** One line under the strip's heading. */
	text: string;
	/** The button, e.g. "Unlock zone rates". */
	cta: string;
}

/**
 * A Pro-only section while VuloCart Pro can't provide it (not installed or not licensed): zyra's dummy data banner with
 * this plugin's texts. Used in place of a "needs Pro" or "activate your license" card, so a store owner sees what the
 * section does instead of being told it is locked.
 */
export function ProSample( { children, feature, text, cta }: ProSampleProps ) {
	return (
		<DummyDataComponent
			variant="banner"
			className="vc-sample"
			feature={ feature }
			heading={ __( 'Available with VuloCart Pro', 'vulocart' ) }
			description={ text }
			cta={ cta }
			labels={ {
				pro: __( 'Pro', 'vulocart' ),
				sample: __( 'Sample', 'vulocart' ),
				bannerNote: __( 'This is dummy data for visualization purposes only.', 'vulocart' ),
			} }
		>
			{ children }
		</DummyDataComponent>
	);
}

/** True while VuloCart Pro can't provide its features here: not installed, or installed without an active license. */
export function proLocked(): boolean {
	return ! vulocartLocalizer.pro_version || ! vulocartLocalizer.is_data_populated;
}

export default ProSample;
