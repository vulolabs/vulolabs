import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { ColumnComponent, ContainerComponent, NavigatorHeaderComponent, PopupComponent, CardComponent, ProPopupComponent, TypographyComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';

import { DOCS_URL } from '../../services/links';
import BuiltinAutomations from './BuiltinAutomations';
import AutomationsProPreview, { CUSTOM_AUTOMATIONS } from './AutomationsProPreview';
import './Automations.scss';

/**
 * Automations, free: the two automations every install has (a website scan and a visibility report), each fully
 * usable, then a short description of the custom automations VuloPilot Pro adds. With Pro, its own Automations page
 * replaces this one (Pro registers the `automations` route after free does) and shows the same two built-ins.
 */
const Automations = () => {
	const [isProPopupOpen, setIsProPopupOpen] = useState(false);
	const openPro = () => setIsProPopupOpen(true);

	return (
		<>
			<NavigatorHeaderComponent
				headerIcon="automation"
				headerTitle={__('Automations', 'vulopilot')}
				headerDescription={__('Routine work VuloPilot runs for you on a schedule, so you never have to remember it.', 'vulopilot')}
				headerCustomContent={
					<ButtonInput
						buttons={[
							{
								text: __('Create automation', 'vulopilot'),
								icon: 'pro-tag',
								color: 'secondary',
								onClick: openPro,
							},
						]}
					/>
				}
			/>

			<ContainerComponent general>
				<ColumnComponent>
					<div className="zyra-page vp-automations">
						<div className="zyra-section-head"><TypographyComponent variant="h4" as="h2">{__('Included with VuloPilot', 'vulopilot')}</TypographyComponent></div>
						<BuiltinAutomations />

						<AutomationsProPreview onLearnMore={openPro} />

						<CardComponent
							titleIcon="document"
							title={__('New to automations?', 'vulopilot')}
							desc={__('How schedules work, what the report contains, and how to change who receives it.', 'vulopilot')}
							link={{ label: __('Read the guide', 'vulopilot'), href: DOCS_URL, target: '_blank' }}
						/>
					</div>
				</ColumnComponent>
			</ContainerComponent>

			<PopupComponent open={isProPopupOpen} onClose={() => setIsProPopupOpen(false)} width={46} height="auto" position="lightbox">
				<ProPopupComponent feature={CUSTOM_AUTOMATIONS} />
			</PopupComponent>
		</>
	);
};

export default Automations;
