import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, DummyDataComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';

interface EmptySampleProps {
	/** Made-up rows in the real list's shape. */
	children: ReactNode;
	/** What is missing, e.g. "No conversations yet". */
	title: string;
	/** One line on what the list will show. */
	text: string;
	/** The real next step, e.g. "Ask AI Copilot". */
	actionLabel: string;
	onAction: () => void;
	icon?: string;
}

/**
 * A list with nothing in it yet: says what is missing, runs the real next step and holds sample rows in the list's own
 * shape. Use it where empty means "not started yet", never where empty is good news.
 */
const EmptySample = ({ children, title, text, actionLabel, onAction, icon = 'info' }: EmptySampleProps) => (
	<CardComponent titleIcon={icon} title={title}>
		<DummyDataComponent
			variant="banner"
			heading={text}
			actions={<ButtonInput buttons={[{ text: actionLabel, color: 'primary', onClick: onAction }]} />}
			labels={{
				sample: __('Sample', 'vulopilot'),
				bannerNote: __('This is dummy data for visualization purposes only.', 'vulopilot'),
			}}
		>
			{children}
		</DummyDataComponent>
	</CardComponent>
);

export default EmptySample;
