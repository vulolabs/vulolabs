/* global vulopilotAppLocalizer */
import { useEffect, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { getApiLink, getApiResponse, sendApiResponse } from '@zyra/core';
import { NoticeComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import { formatWpDate } from '../../services/formatWpDate';

interface TestAlertResult {
	success: boolean;
	message: string;
}

interface StoredSettings {
	crawler_alert_last_test_sent?: string;
}

const nonceHeaders = { headers: { 'X-WP-Nonce': vulopilotAppLocalizer.nonce } };

/** Unlike BackupStoragePanel.tsx. */
const CrawlerAlertTestPanel = () => {
	const [lastSentAt, setLastSentAt] = useState<string | null>(null);
	const [isSending, setIsSending] = useState(false);
	const [result, setResult] = useState<TestAlertResult | null>(null);

	useEffect(() => {
		getApiResponse<StoredSettings>(getApiLink(vulopilotAppLocalizer, 'settings'), nonceHeaders).then(
			(response) => {
				if (response?.crawler_alert_last_test_sent) {
					setLastSentAt(response.crawler_alert_last_test_sent);
				}
			}
		);
	}, []);

	const sendTestAlert = () => {
		setIsSending(true);
		setResult(null);

		sendApiResponse<TestAlertResult>(
			vulopilotAppLocalizer,
			getApiLink(vulopilotAppLocalizer, 'settings/test-crawler-alert'),
			{}
		)
			.then((response) => {
				if (!response) {
					return;
				}
				setResult(response);
				if (response.success) {
					setLastSentAt(new Date().toISOString());
				}
			})
			.finally(() => setIsSending(false));
	};

	return (
		<div className="crawler-alert-test-panel">
			<ButtonInput
				wrapperClass="crawler-alert-test-button"
				position="left"
				buttons={[
					{
						text: isSending
							? __('Sending…', 'vulopilot')
							: __('Send Test Alert', 'vulopilot'),
						icon: 'send',
						disabled: isSending,
						onClick: sendTestAlert,
					},
				]}
			/>

			{result && (
				<NoticeComponent
					displayPosition="inline"
					type={result.success ? 'success' : 'error'}
					message={result.message}
				/>
			)}

			{!result && lastSentAt && (
				<NoticeComponent
					displayPosition="inline"
					type="success"
					message={`${__('Last test alert sent successfully on', 'vulopilot')} ${formatWpDate(lastSentAt)}`}
				/>
			)}
		</div>
	);
};

export default CrawlerAlertTestPanel;
