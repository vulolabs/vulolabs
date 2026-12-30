/* global vulopilotAppLocalizer */
import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { getApiLink, sendApiResponse } from '@zyra/core';
import { NoticeManager } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import { useSetting } from '../../../contexts/SettingContext';

/** Settings → Scanning → Security's own "Restore Defaults" button. */
const DEFAULTS: Record<string, unknown> = {
	enable_weak_password_scanner: ['enable_weak_password_scanner'],
	enable_basic_vulnerabilities_scanner: ['enable_basic_vulnerabilities_scanner'],
	enable_core_file_integrity_scanner: ['enable_core_file_integrity_scanner'],
	enable_malware_scanner: ['enable_malware_scanner'],
	enable_rest_api_scanner: ['enable_rest_api_scanner'],
	enable_login_protection: ['enable_login_protection'],
	login_max_attempts: 5,
	login_lockout_minutes: 15,
	enable_firewall: ['enable_firewall'],
	enable_firewall_blocking: [],
	security_scan_frequency: 'daily',
	security_alerts_enabled: [],
	security_alert_email: '',
	security_alert_min_severity: 'high',
	enable_integrity_monitoring: ['enable_integrity_monitoring'],
	integrity_monitoring_max_files: 2000,
};

const SecurityRestoreDefaultsHeader = () => {
	const { updateSetting } = useSetting();
	const [isResetting, setIsResetting] = useState(false);

	const restoreDefaults = () => {
		setIsResetting(true);

		sendApiResponse(vulopilotAppLocalizer, getApiLink(vulopilotAppLocalizer, 'settings'), {
			setting: DEFAULTS,
			settingName: 'security-scanning',
		})
			.then((response) => {
				NoticeManager.add({
					uniqueKey: 'vulopilot-security-restore-defaults',
					type: response ? 'success' : 'error',
					position: 'float',
					message: response
						? __('Settings restored to defaults.', 'vulopilot')
						: __('Could not restore defaults. Please try again.', 'vulopilot'),
				});
				if (!response) {
					return;
				}
				Object.entries(DEFAULTS).forEach(([key, value]) => updateSetting(key, value));
			})
			.finally(() => setIsResetting(false));
	};

	return (
		<ButtonInput
			wrapperClass="ai-visibility-restore-defaults"
			buttons={[
				{
					text: isResetting ? __('Restoring…', 'vulopilot') : __('Restore Defaults', 'vulopilot'),
					icon: 'refresh',
					color: 'border-primary',
					disabled: isResetting,
					onClick: restoreDefaults,
				},
			]}
		/>
	);
};

export default SecurityRestoreDefaultsHeader;
