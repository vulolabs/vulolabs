import { useState } from 'react';
import type { ComponentType } from 'react';
import { __ } from '@wordpress/i18n';
import {
	CardComponent,
	PopupComponent,
	ProPopupComponent,
	DummyDataComponent,
} from '@zyra/components';
import { BlurredProContent } from '../../components/UpgradeToProOverlay';
import ReportsDummyRows from './ReportsDummyRows';
import { useFilterSlot } from '../../services/useFilterSlot';

interface ReportHistoryTableProps {
	refreshSignal?: number;
}

const ReportHistoryTable = ({ refreshSignal }: ReportHistoryTableProps) => {
	const [isProPopupOpen, setIsProPopupOpen] = useState(false);
	const RealPanel = useFilterSlot<
		ComponentType<{ refreshSignal?: number }>
	>('vulopilot_report_history_panel');

	return (
		<CardComponent
			id="reports-history"
			title={__('Report History', 'vulopilot')}
			titleIcon="clock"
			desc={__('A complete log of all generated reports.', 'vulopilot')}
		>
			{RealPanel ? (
				<RealPanel refreshSignal={refreshSignal} />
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

export default ReportHistoryTable;
