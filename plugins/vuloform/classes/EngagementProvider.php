<?php
/**
 * EngagementProvider class file.
 *
 * @package VuloForm
 */

namespace VuloForm;

defined( 'ABSPATH' ) || exit;

use VuloLabs\Engagement\Engagement;
use VuloLabs\Engagement\VuloCloudTracker;

/**
 * Registers VuloForm as a consumer of the shared Engagement Framework's telemetry opt-in.
 *
 * @since 1.0.0
 */
class EngagementProvider {

	/**
	 * Registers the provider if the shared framework package is available.
	 */
	public function __construct() {
		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'vuloform_loaded', array( $this, 'register' ) );
	}

	/**
	 * Register this plugin with the shared framework and its opt-in usage telemetry.
	 */
	public function register() {
		Engagement::instance()->register_provider( 'vuloform', VuloForm()->rest_namespace );

		new VuloCloudTracker(
			array(
				'plugin_id'        => 'vuloform',
				'plugin_version'   => VuloForm()->version,
				'vulocloud_url'    => VULOFORM_VULOCLOUD_URL,
				'vulocloud_org_id' => VULOFORM_VULOCLOUD_ORGANIZATION_ID,
				'rest_namespace'   => VuloForm()->rest_namespace,
				'plugin_label'     => 'VuloForm',
				'plugin_base'      => VuloForm()->plugin_base,
			)
		);
	}
}
