import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';

export const BlurredProContent = ({
	contentClassName,
	onClick,
	children,
	icon = 'pro-tag',
	title = __('Available with VuloPilot Pro', 'vulopilot'),
	desc = __('Unlock the full VuloPilot toolkit', 'vulopilot'),
	buttonText = __('Unlock with Pro', 'vulopilot'),
	buttonColor = 'primary',
}: {
	/** The sample content's own class, for its rows and bars. */
	contentClassName: string;
	onClick: () => void;
	children: ReactNode;
	icon?: string;
	title?: string;
	desc?: string;
	buttonText?: string;
	/** `admin-btn` modifier for the button (e.g. `primary`, `orange-bg`). */
	buttonColor?: string;
}) => (
	<CardComponent
		titleIcon={icon}
		title={title}
		desc={desc}
		badges={[{ text: __('Sample', 'vulopilot') }]}
		action={<ButtonInput buttons={[{ text: buttonText, color: buttonColor, onClick }]} />}
	>
		<div className={contentClassName}>{children}</div>
	</CardComponent>
);
