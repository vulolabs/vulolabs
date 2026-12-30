/* global catalogxAppLocalizer */
import React from 'react';
import { __ } from '@wordpress/i18n';
import {
	CardComponent,
	FormGroupComponent,
	FormGroupWrapperComponent,
	NoticeComponent,
	ProPopupComponent,
	DummyDataComponent,
} from '@zyra/components';
import { TextInput } from '@zyra/inputs';
import { FormPreview, useVuloFormPreview } from 'zyra';
import { vuloFormPreviewLabels } from '../../../services/vuloFormPreviewLabels';

/** Settings → Wholesale: default name/email fields shown when VuloForm isn't active. */
const DefaultWholesaleFields: React.FC<{
	wholesale: { plugin_url: string; can_activate: boolean };
}> = ({ wholesale }) => (
	<CardComponent
		title={__('Wholesale registration form', 'woocommerce-catalog-enquiry')}
		titleIcon="form"
		desc={__('Name and email are collected by default.', 'woocommerce-catalog-enquiry')}
	>
		<NoticeComponent
			type="info"
			displayPosition="inline-notice"
			message={__(
				'No account or login is required to apply -- a visitor submits their name and email, and an account is created for them if they don’t already have one.',
				'woocommerce-catalog-enquiry'
			)}
		/>

		<FormGroupWrapperComponent>
			<FormGroupComponent row label={__('Name', 'woocommerce-catalog-enquiry')}>
				<TextInput value="" disabled onChange={() => {}} />
			</FormGroupComponent>
			<FormGroupComponent row label={__('Email', 'woocommerce-catalog-enquiry')}>
				<TextInput value="" disabled onChange={() => {}} />
			</FormGroupComponent>
		</FormGroupWrapperComponent>

		<DummyDataComponent
			compact
			feature={{
				icon: 'form',
				title: __('Qualify wholesale buyers upfront', 'woocommerce-catalog-enquiry'),
				description: __(
					'Name and email are enough to apply. Install VuloForm for free to ask for business/tax details or expected order volume, and to edit this form yourself -- no code needed.',
					'woocommerce-catalog-enquiry'
				),
			}}
			heading={__('Qualify wholesale buyers upfront', 'woocommerce-catalog-enquiry')}
			actions={
				<>
					<a className="zyra-locked-button" href={wholesale.plugin_url}>
						{wholesale.can_activate
							? __('Activate VuloForm', 'woocommerce-catalog-enquiry')
							: __('Install VuloForm for free', 'woocommerce-catalog-enquiry')}
					</a>
					<a
						className="zyra-locked-link"
						href="https://wordpress.org/plugins/vuloform/"
						target="_blank"
						rel="noopener noreferrer"
					>
						{__('See what it adds', 'woocommerce-catalog-enquiry')}
					</a>
				</>
			}
			note=""
		>
			<FormGroupWrapperComponent>
				<FormGroupComponent
					row
					label={__('Business/tax details', 'woocommerce-catalog-enquiry')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
				<FormGroupComponent
					row
					label={__('Expected order volume', 'woocommerce-catalog-enquiry')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
			</FormGroupWrapperComponent>
		</DummyDataComponent>
	</CardComponent>
);

/**
 * Settings → Wholesale: VuloForm-powered form preview for Pro, same upgrade card Free already
 * sees elsewhere in CatalogX (`proSetting` fields) otherwise.
 */
const WholesaleFormPanel: React.FC = () => {
	const loadErrorMessage = __('The form could not be loaded.', 'woocommerce-catalog-enquiry');
	const wholesale = catalogxAppLocalizer.vuloform_wholesale;

	// Hooks must run unconditionally -- call it with a 0 form id (a no-op fetch) when there's
	// nothing to preview yet (no license, or the field isn't localized for a free-tier site).
	const { data: embed, error } = useVuloFormPreview(
		catalogxAppLocalizer.apiUrl,
		wholesale?.form_id ?? 0,
		Boolean(wholesale?.installed),
		loadErrorMessage
	);

	if (!catalogxAppLocalizer.is_data_populated || !wholesale) {
		return (
			<ProPopupComponent
				feature={{
					title: __('Wholesale form builder', 'woocommerce-catalog-enquiry'),
					description: __(
						'Build and customize the wholesale registration form with VuloForm.',
						'woocommerce-catalog-enquiry'
					),
					icon: 'wholesale',
				}}
			/>
		);
	}

	if (!wholesale.installed) {
		return <DefaultWholesaleFields wholesale={wholesale} />;
	}

	return (
		<FormPreview
			adminUrl={catalogxAppLocalizer.url}
			installed={wholesale.installed}
			pluginUrl={wholesale.plugin_url}
			canActivate={wholesale.can_activate}
			formId={wholesale.form_id}
			embed={embed}
			error={error}
			{...vuloFormPreviewLabels()}
		/>
	);
};

export default WholesaleFormPanel;
