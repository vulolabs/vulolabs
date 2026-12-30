/* global multivendorxAppLocalizer */
import { useState, useEffect } from 'react';
import { getApiLink } from '@zyra/core';
import axios from 'axios';
import { __ } from '@wordpress/i18n';
import { PopupComponent, NoticeManager, CardComponent } from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
interface ConnectedProfiles {
	[key: string]: {
		id?: string;
		name?: string;
		email?: string;
		connected_at?: string;
		[key: string]: unknown;
	};
}
interface VerificationMethod {
	active: boolean;
	label: string;
	required?: boolean;
	[key: string]: unknown;
}
const Verification = () => {
	const allVerificationMethods = multivendorxAppLocalizer.all_verification_methods;
	const [connectedProfiles, setConnectedProfiles] =
		useState<ConnectedProfiles>({});
	const [loading, setLoading] = useState<string>('');
	const [statusMessage, setStatusMessage] = useState<{
		type: string;
		text: string;
	} | null>(null);

	useEffect(() => {
		fetchConnectedProfiles();
		checkUrlStatus();
	}, []);

	const checkUrlStatus = () => {
		const urlParams = new URLSearchParams(window.location.search);
		const verificationStatus = urlParams.get('social_verification');
		const message = urlParams.get('message');

		if (verificationStatus && message) {
			setStatusMessage({
				type: verificationStatus,
				text: decodeURIComponent(message),
			});

			// Clean URL
			const cleanUrl = window.location.pathname + '?tab=verification';
			window.history.replaceState({}, document.title, cleanUrl);

			// Auto-hide success messages after 5 seconds
			if (verificationStatus === 'success') {
				setTimeout(() => {
					setStatusMessage(null);
				}, 5000);
			}
		}
	};

	const fetchConnectedProfiles = async () => {
		try {
			const response = await axios({
				method: 'GET',
				url: getApiLink(multivendorxAppLocalizer, 'stores/social-profiles'),
				headers: {
					'X-WP-Nonce': multivendorxAppLocalizer.nonce,
					'Content-Type': 'application/json',
				},
			});

			const data = response.data;
			if (data.success) {
				setConnectedProfiles(data.data || {});
			}
		} catch (error) {
			console.error('Error fetching connected profiles:', error);
		}
	};

	const connectSocialProfile = async (provider: string) => {
		setLoading(provider);
		try {
			const response = await axios({
				method: 'POST',
				url: getApiLink(multivendorxAppLocalizer, 'stores/connect-social'),
				headers: {
					'X-WP-Nonce': multivendorxAppLocalizer.nonce,
					'Content-Type': 'application/json',
				},
				data: { provider },
			});

			const data = response.data;
			if (data.success && data.data.redirect_url) {
				window.location.href = data.data.redirect_url;
			} else {
				NoticeManager.add({
					title: __('Error', 'dc-woocommerce-multi-vendor'),
					message: 'Failed to connect: ' + (data.message || 'Unknown error'),
					type: 'error',
					position: 'float',
				});
			}
		} catch (error) {
			console.error('Error connecting social profile:', error);
			const errorMessage =
				error.response?.data?.message ||
				'Failed to connect social profile';
			NoticeManager.add({
				title: __('Error', 'dc-woocommerce-multi-vendor'),
				message: errorMessage,
				type: 'error',
				position: 'float',
			});
		} finally {
			setLoading('');
		}
	};

	// The provider waiting for the disconnect to be confirmed.
	const [disconnectProvider, setDisconnectProvider] = useState('');
	const disconnectSocialProfile = async (provider: string) => {
		try {
			const response = await axios({
				method: 'POST',
				url: getApiLink(multivendorxAppLocalizer, 'stores/disconnect-social'),
				headers: {
					'X-WP-Nonce': multivendorxAppLocalizer.nonce,
					'Content-Type': 'application/json',
				},
				data: { provider },
			});

			const data = response.data;
			if (data.success) {
				setConnectedProfiles((prev) => {
					const updated = { ...prev };
					delete updated[provider];
					return updated;
				});
				NoticeManager.add({
					title: __('Success', 'dc-woocommerce-multi-vendor'),
					message: 'Social profile disconnected successfully',
					type: 'success',
					position: 'float',
				});
			} else {
				NoticeManager.add({
					title: __('Error', 'dc-woocommerce-multi-vendor'),
					message: 'Failed to disconnect: ' + (data.message || 'Unknown error'),
					type: 'error',
					position: 'float',
				});
			}
		} catch (error) {
			console.error('Error disconnecting social profile:', error);
			const errorMessage =
				error.response?.data?.message ||
				'Failed to disconnect social profile';
			NoticeManager.add({
				title: __('Error', 'dc-woocommerce-multi-vendor'),
				message: errorMessage,
				type: 'error',
				position: 'float',
			});
		}
	};

	const getSocialStatus = (provider: string) => {
		return connectedProfiles[provider] ? 'connected' : 'not_connected';
	};

	const getButtonConfig = (provider: string) => {
		const status = getSocialStatus(provider);

		switch (status) {
			case 'connected':
				return {
					text: 'Connected',
					class: 'admin-btn btn-green',
					action: () => setDisconnectProvider(provider),
					disabled: false,
				};
			case 'not_connected':
				return {
					text: loading === provider ? 'Connecting...' : 'Connect',
					class: 'admin-btn btn-secondary',
					action: () => connectSocialProfile(provider),
					disabled: loading !== '',
				};
			default:
				return {
					text: 'Connect',
					class: 'admin-btn btn-secondary',
					action: () => connectSocialProfile(provider),
					disabled: false,
				};
		}
	};

	const renderSocialVerification = () => {
		const socialConfigs = [
			{
				provider: 'linkedin',
				icon: 'adminfont-linkedin yellow',
				name: __('Verify via LinkedIn', 'dc-woocommerce-multi-vendor'),
				enabled:
					allVerificationMethods?.['social-verification']
						?.social_verification_methods?.['linkedin-connect']
						?.enable,
			},
			{
				provider: 'google',
				icon: 'adminfont-google yellow',
				name: __('Verify via Google', 'dc-woocommerce-multi-vendor'),
				enabled:
					allVerificationMethods?.['social-verification']
						?.social_verification_methods?.['google-connect']
						?.enable,
			},
			{
				provider: 'facebook',
				icon: 'adminfont-facebook yellow',
				name: __('Verify via Facebook', 'dc-woocommerce-multi-vendor'),
				enabled:
					allVerificationMethods?.['social-verification']
						?.social_verification_methods?.['facebook-connect']
						?.enable,
			},
			{
				provider: 'twitter',
				icon: 'adminfont-twitter yellow',
				name: __('Verify via Twitter', 'dc-woocommerce-multi-vendor'),
				enabled:
					allVerificationMethods?.['social-verification']
						?.social_verification_methods?.['twitter-connect']
						?.enable,
			},
		];

		return socialConfigs
			.map((social) => {
				if (!social.enabled) {
					return null;
				}

				const buttonConfig = getButtonConfig(social.provider);

				return (
					<div key={social.provider} className="varification-wrapper">
						<div className="left">
							<i className={social.icon}></i>
							<div className="name">{social.name}</div>
						</div>
						<div className="right">
							<ButtonInput unstyled type="button"
								className={buttonConfig.class}
								onClick={buttonConfig.action}
								disabled={buttonConfig.disabled}
							>
								{buttonConfig.text}
							</ButtonInput>
						</div>
					</div>
				);
			})
			.filter(Boolean);
	};
	return (
		<>
			{/* Status Messages */}
			{statusMessage && (
				<div
					className={`alert alert-${
						statusMessage.type === 'success' ? 'success' : 'error'
					}`}
				>
					{statusMessage.text}
					<ButtonInput unstyled type="button"
						className="alert-close"
						onClick={() => setStatusMessage(null)}
					>
						×
					</ButtonInput>
				</div>
			)}

			<div className="card-wrapper">
				<CardComponent>
					<div className="card-title">
						{__('Identity Documents', 'dc-woocommerce-multi-vendor')}
					</div>

					{/* Identity Verification Methods */}
					{allVerificationMethods?.[
						'id-verification'
					]?.verification_methods?.map(
						(method: VerificationMethod, index: number) =>
							method.active && (
								<div
									key={index}
									className="varification-wrapper"
								>
									<div className="left">
										<i className="adminfont-verification3 yellow"></i>
										<div className="name">
											{method.label}
										</div>
										{method.required && (
											<span className="required-badge">
												{__('Required', 'dc-woocommerce-multi-vendor')}
											</span>
										)}
									</div>
									<div className="right">
										<div className="admin-btn btn-secondary">
											{__('Verify Now', 'dc-woocommerce-multi-vendor')}
										</div>
									</div>
								</div>
							)
					)}

					<div className="card-title">
						{__('Required Information', 'dc-woocommerce-multi-vendor')}
					</div>

					{/* Add your required information fields here */}

					<div className="card-title">
						{__('Social Profiles', 'dc-woocommerce-multi-vendor')}
					</div>

					{renderSocialVerification()}
				</CardComponent>
			</div>
			<PopupComponent
				variant="confirm"
				open={'' !== disconnectProvider}
				onClose={() => setDisconnectProvider('')}
				confirm={{
					title: __('Disconnect profile', 'dc-woocommerce-multi-vendor'),
					message: __('Are you sure you want to disconnect this social profile?', 'dc-woocommerce-multi-vendor'),
					confirmText: __('Disconnect', 'dc-woocommerce-multi-vendor'),
					confirmIcon: 'close',
					onConfirm: () => {
						disconnectSocialProfile(disconnectProvider);
						setDisconnectProvider('');
					},
				}}
			/>
		</>
	);
};

export default Verification;
