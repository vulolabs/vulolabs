/* global notifimaAppLocalizer */
import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import {
	CardComponent,
	FormGroupComponent,
	FormGroupWrapperComponent,
	DummyDataComponent,
} from '@zyra/components';
import { TextInput } from '@zyra/inputs';
import { FormPreview, useVuloFormPreview } from 'zyra';

/** Settings → Subscription Form Designer: default email field shown when VuloForm isn't active. */
const DefaultSubscriptionField: React.FC = () => (
	<CardComponent
		title={__('Subscription form', 'woocommerce-product-stock-alert')}
		titleIcon="bell"
		desc={__(
			'Collects an email address to notify a visitor when this product is back in stock.',
			'woocommerce-product-stock-alert'
		)}
	>
		<FormGroupWrapperComponent>
			<FormGroupComponent row label={__('Email', 'woocommerce-product-stock-alert')}>
				<TextInput value="" disabled onChange={() => {}} />
			</FormGroupComponent>
		</FormGroupWrapperComponent>

		<DummyDataComponent
			compact
			feature={{
				icon: 'form',
				title: __('Catch every restock sale', 'woocommerce-product-stock-alert'),
				description: __(
					'An email gets the alert out. Install VuloForm for free to also collect a phone number for SMS, customize the wording, and edit this form yourself -- no code needed.',
					'woocommerce-product-stock-alert'
				),
			}}
			heading={__('Catch every restock sale', 'woocommerce-product-stock-alert')}
			actions={
				<>
					<a
						className="zyra-locked-button"
						href={notifimaAppLocalizer.vuloform.plugin_url}
					>
						{notifimaAppLocalizer.vuloform.can_activate
							? __('Activate VuloForm', 'woocommerce-product-stock-alert')
							: __('Install VuloForm for free', 'woocommerce-product-stock-alert')}
					</a>
					<a
						className="zyra-locked-link"
						href="https://wordpress.org/plugins/vuloform/"
						target="_blank"
						rel="noopener noreferrer"
					>
						{__('See what it adds', 'woocommerce-product-stock-alert')}
					</a>
				</>
			}
			note=""
		>
			<FormGroupWrapperComponent>
				<FormGroupComponent
					row
					label={__('Phone (for SMS alerts)', 'woocommerce-product-stock-alert')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
				<FormGroupComponent
					row
					label={__('Message to shopper', 'woocommerce-product-stock-alert')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
				<FormGroupComponent
					row
					label={__('Marketing consent', 'woocommerce-product-stock-alert')}
				>
					<TextInput value="" disabled onChange={() => {}} />
				</FormGroupComponent>
			</FormGroupWrapperComponent>
		</DummyDataComponent>
	</CardComponent>
);

/** Settings → Subscription Form Designer: a preview of the VuloForm subscription form. */
const VuloFormPanel: React.FC = () => {
	const loadErrorMessage = __(
		'The subscription form could not be loaded.',
		'woocommerce-product-stock-alert'
	);
	const { data: embed, error } = useVuloFormPreview(
		notifimaAppLocalizer.apiUrl,
		notifimaAppLocalizer.vuloform.form_id,
		notifimaAppLocalizer.vuloform.installed,
		loadErrorMessage
	);

	if (!notifimaAppLocalizer.vuloform.installed) {
		return <DefaultSubscriptionField />;
	}

	return (
		<FormPreview
			adminUrl={notifimaAppLocalizer.admin_url}
			installed={notifimaAppLocalizer.vuloform.installed}
			pluginUrl={notifimaAppLocalizer.vuloform.plugin_url}
			canActivate={notifimaAppLocalizer.vuloform.can_activate}
			formId={notifimaAppLocalizer.vuloform.form_id}
			embed={embed}
			error={error}
			companionTitle={__('Enable VuloForm', 'woocommerce-product-stock-alert')}
			companionDesc={__(
				'The back in stock subscription form is built with VuloForm. Activate the plugin to show the form on your products and edit it here.',
				'woocommerce-product-stock-alert'
			)}
			activateLabel={__('Activate VuloForm', 'woocommerce-product-stock-alert')}
			installLabel={__('Install VuloForm for free', 'woocommerce-product-stock-alert')}
			editLabel={__('Edit form', 'woocommerce-product-stock-alert')}
			noticeText={sprintf(
				/* translators: %s: VuloForm link. */
				__(
					'This form is editable in %s. Use Edit form to change its fields and settings. Changes show here after you save the form and reload this page.',
					'woocommerce-product-stock-alert'
				),
				'<a href="https://wordpress.org/plugins/vuloform/" target="_blank" rel="noopener noreferrer"><strong>VuloForm</strong></a>'
			)}
		/>
	);
};

export default VuloFormPanel;
