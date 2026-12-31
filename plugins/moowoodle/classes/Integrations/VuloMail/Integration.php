<?php
/**
 * VuloMail integration class file.
 *
 * @package MooWoodle
 */

namespace MooWoodle\Integrations\VuloMail;

use VuloLabs\Integrations\VuloMailIntegration;

defined( 'ABSPATH' ) || exit;

/**
 * Supplies MooWoodle's email defaults and sender identifier to the shared VuloMail integration.
 *
 * @since 3.3.0
 */
class Integration extends VuloMailIntegration {

	/**
	 * Return MooWoodle's default email templates.
	 *
	 * @return array
	 */
	protected static function templates() {
		return Templates::defaults();
	}

	/**
	 * Identify MooWoodle as the email sender.
	 *
	 * @return string
	 */
	protected static function source() {
		return 'moowoodle';
	}

	/**
	 * The install-state data the Email Customizer settings tab needs.
	 *
	 * @return array {installed, plugin_url, available, edit_url, template_name, subject, content}
	 */
	public static function get_admin_localize_data() {
		// "Installed" means active -- VuloMail's classes only autoload while active.
		$installed = class_exists( '\VuloMail\VuloMail' );
		$available = $installed && class_exists( '\VuloMail\Templates\Registry' );

		$edit_url = '';

		if ( $available && \VuloMail\Templates\Registry::load( Templates::ENROLLMENT ) ) {
			$edit_url = function_exists( 'vulomail_get_template_edit_url' )
				? vulomail_get_template_edit_url( Templates::ENROLLMENT )
				: admin_url( 'admin.php?page=vulomail#&tab=email-templates&template=' . Templates::ENROLLMENT );
		}

		$default = Templates::defaults()[ Templates::ENROLLMENT ];

		return array(
			'installed'     => $installed,
			'plugin_url'    => $installed ? admin_url( 'plugins.php' ) : admin_url( 'plugin-install.php?s=VuloMail&tab=search&type=term' ),
			'available'     => $available,
			'edit_url'      => $edit_url,
			'template_name' => Templates::ENROLLMENT,
			'subject'       => $default['subject'],
			'content'       => $default['content'],
		);
	}
}
