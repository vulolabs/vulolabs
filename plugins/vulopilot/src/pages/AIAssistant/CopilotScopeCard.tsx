import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, IconComponent } from '@zyra/components';


/** What the Copilot will and will not change - the trust contract, in view rather than behind a tooltip. */
const CopilotScopeCard: React.FC = () => (
	<CardComponent
		title={__('What Copilot does', 'vulopilot')}
		desc={__('Nothing changes on your site without your say.', 'vulopilot')}
	>
		<ul className="zyra-list vp-scope">
			<li>
				<IconComponent variant="tile" name="edit" tone="green" tileSize="sm" />
				<div className="zyra-list-main">
					<strong>{__('Writes blog posts', 'vulopilot')}</strong>
					<span>{__('Saved as drafts and logged to History, with Undo.', 'vulopilot')}</span>
				</div>
			</li>
			<li>
				<IconComponent variant="tile" name="search-discovery" tone="blue" tileSize="sm" />
				<div className="zyra-list-main">
					<strong>{__('Advises on the rest', 'vulopilot')}</strong>
					<span>{__('SEO, speed, security and store answers based on your real data.', 'vulopilot')}</span>
				</div>
			</li>
			<li>
				<IconComponent variant="tile" name="approval" tone="primary" tileSize="sm" />
				<div className="zyra-list-main">
					<strong>{__('Asks before going live', 'vulopilot')}</strong>
					<span>{__('Even with Auto-apply on, fixes wait for your approval.', 'vulopilot')}</span>
				</div>
			</li>
		</ul>
	</CardComponent>
);

export default CopilotScopeCard;
