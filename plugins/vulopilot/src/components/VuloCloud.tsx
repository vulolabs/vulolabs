import { ButtonInput } from '@zyra/inputs';
import { NoticeComponent } from '@zyra/components';
import { __ } from '@wordpress/i18n';
import { useConnectVuloCloud } from '../services/useConnectVuloCloud';

/** The popup an AI feature opens until this site is connected to VuloCloud. Put it inside a lightbox PopupComponent. */
export const VuloCloudPopup = () => {
	const { isConnecting, handleConnect } = useConnectVuloCloud();

	return (
		<div className="popup-wrapper zyra-pro-popup-dialog">
			<div className="popup-header">
				<i className="adminfont-cloud-upload" aria-hidden="true" />
			</div>
			<div className="popup-body">
				<div className="module-name">
					{__('Connect to VuloCloud', 'vulopilot')}
				</div>
				<div className="module-desc">
					{__(
						'This feature runs on AI credits. Connect once and get 100 free credits to start using it.',
						'vulopilot'
					)}
				</div>
				<ButtonInput
					position="center"
					buttons={[
						{
							icon: 'link',
							text: isConnecting
								? __('Connecting…', 'vulopilot')
								: __('Claim 100 free credits', 'vulopilot'),
							disabled: isConnecting,
							onClick: handleConnect,
						},
					]}
				/>
				<span className="zyra-pro-popup-note">
					{__('No credit card required', 'vulopilot')}
				</span>
			</div>
		</div>
	);
};

export const VuloCloudInlineNotice = () => {
	const { isConnecting, handleConnect } = useConnectVuloCloud();

	return (
		<NoticeComponent
			displayPosition="inline-notice"
			type="info"
			title={__('Connect to VuloCloud', 'vulopilot')}
			message={__(
				'Claim 100 Free AI Credits - no credit card required - to use this feature.',
				'vulopilot'
			)}
			actionLabel={
				isConnecting
					? __('Connecting…', 'vulopilot')
					: __('Connect to VuloCloud', 'vulopilot')
			}
			onAction={handleConnect}
		/>
	);
};
