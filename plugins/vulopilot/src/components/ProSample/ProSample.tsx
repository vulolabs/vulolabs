import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, DummyDataComponent, type ProFeature } from '@zyra/components';

interface ProSampleProps {
	/** What the section shows with Pro: made-up content in the real section's shape. */
	children: ReactNode;
	/** The feature this section is; the Pro popup lists it first. */
	feature: ProFeature;
	/** One line under the strip's heading. */
	text: string;
	/** The button, e.g. "Unlock daily trends". */
	cta: string;
}

/**
 * A Pro-only section on the free plugin: zyra's dummy data banner with this plugin's texts. Free ships no code for the
 * feature itself - only this picture of it - so nothing in the free plugin is locked.
 */
const ProSample = ({ children, feature, text, cta }: ProSampleProps) => (
	<CardComponent>
		<DummyDataComponent
			variant="banner"
			feature={feature}
			heading={__('Available with VuloPilot Pro', 'vulopilot')}
			description={text}
			cta={cta}
			labels={{
				pro: __('Pro', 'vulopilot'),
				sample: __('Sample', 'vulopilot'),
				bannerNote: __('This is dummy data for visualization purposes only.', 'vulopilot'),
			}}
		>
			{children}
		</DummyDataComponent>
	</CardComponent>
);

export default ProSample;
