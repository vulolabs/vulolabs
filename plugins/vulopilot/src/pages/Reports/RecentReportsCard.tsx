import { useState } from 'react';
import type { ComponentType } from 'react';
import { __ } from '@wordpress/i18n';
import { scrollToId } from '@zyra/core';
import {
	CardComponent,
	PopupComponent,
	ProPopupComponent,
	DummyDataComponent,
} from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import { BlurredProContent } from '../../components/UpgradeToProOverlay';
import ReportsDummyRows from './ReportsDummyRows';
import { useFilterSlot } from '../../services/useFilterSlot';

interface RecentReportsCardProps {
	days: number;
	refreshSignal?: number;
}

const RecentReportsCard = ({ days, refreshSignal }: RecentReportsCardProps) => {
	const [isProPopupOpen, setIsProPopupOpen] = useState(false);
	const RealPanel = useFilterSlot<
		ComponentType<{ days: number; refreshSignal?: number }>
	>('vulopilot_recent_reports_panel');

	return (
		<CardComponent
			title={__('Recent Reports', 'vulopilot')}
			titleIcon="document"
			desc={__('Your latest generated reports.', 'vulopilot')}
			action={
				<ButtonInput
					buttons={[
						{
							text: __('View All Reports', 'vulopilot'),
							rightIcon: 'arrow-right',
							color: 'text-primary',
							onClick: () => scrollToId('reports-history'),
						},
					]}
				/>
			}
		>
			{RealPanel ? (
				<RealPanel days={days} refreshSignal={refreshSignal} />
			) : (
				<>
					<BlurredProContent
						contentClassName="reports-dummy-content"
						onClick={() => setIsProPopupOpen(true)}
					>
						<ReportsDummyRows />
					</BlurredProContent>
					<DummyDataComponent variant="banner" note={__('This is dummy data for visualization purposes only.', 'vulopilot')} />
					<PopupComponent
						open={isProPopupOpen}
						onClose={() => setIsProPopupOpen(false)}
						width={31.25}
						height="auto"
						position="lightbox"
					>
						<ProPopupComponent />
					</PopupComponent>
				</>
			)}
		</CardComponent>
	);
};

export default RecentReportsCard;
