import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, SkeletonComponent, ButtonInput } from '@zyra/components';

interface DashboardWidgetProps {
	title: React.ReactNode;
	icon: string;
	isLoading?: boolean;
	onHide: () => void;
	isCustomizing: boolean;
	children: React.ReactNode;
	/** A short subtitle under the title. */
	desc?: React.ReactNode;
	/** An optional always-visible header control (a link to another page, a period switch). */
	headerAction?: React.ReactNode;
	/** Anchor id, so other screens can link straight to this card. */
	id?: string;
	/** A "Full report" style link at the right of the header. */
	headerLink?: { label: string; href: string };
}

/**
 * The one shell every dashboard widget renders inside: zyra's CardComponent.
 * While customizing, the header action makes way for "Hide" and the drag handle DashboardGrid sorts by.
 */
const DashboardWidget: React.FC<DashboardWidgetProps> = ({
	title,
	icon,
	isLoading,
	onHide,
	isCustomizing,
	children,
	desc,
	headerAction,
	headerLink,
	id,
}) => (
	<CardComponent
		className="dashboard-widget"
		id={id}
		titleIcon={icon}
		title={title}
		desc={desc}
		link={isCustomizing ? undefined : headerLink}
		action={
			isCustomizing ? (
				<div className="vp-widget-tools">
					<ButtonInput unstyled type="button" className="vp-widget-tool" onClick={onHide}>
						<i className="adminfont-eye-blocked" aria-hidden="true" />
						{__('Hide', 'vulopilot')}
					</ButtonInput>
					{/* DashboardGrid.tsx sorts by `handle=".widget-drag-handle"`. */}
					<span className="vp-widget-tool is-handle widget-drag-handle" title={__('Drag to reorder', 'vulopilot')}>
						<i className="adminfont-move" aria-hidden="true" />
						<span className="screen-reader-text">{__('Drag to reorder', 'vulopilot')}</span>
					</span>
				</div>
			) : (
				headerAction
			)
		}
	>
		{isLoading ? <SkeletonComponent variant="rectangular" height={7} /> : children}
	</CardComponent>
);

export default DashboardWidget;
