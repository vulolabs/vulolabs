<?php
/**
 * EngagementProvider class file.
 *
 * @package VuloMail
 */

namespace VuloMail;

defined( 'ABSPATH' ) || exit;

use VuloLabs\Engagement\Engagement;
use VuloLabs\Engagement\VuloCloudTracker;

/**
 * Registers VuloMail as a consumer of the shared Engagement Framework's telemetry opt-in.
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

		add_action( 'vulomail_loaded', array( $this, 'register' ) );
	}

	/**
	 * Register this plugin with the shared framework and its opt-in usage telemetry.
	 */
	public function register() {
		Engagement::instance()->register_provider( 'vulomail', VuloMail()->rest_namespace );

		new VuloCloudTracker(
			array(
				'plugin_id'        => 'vulomail',
				'plugin_version'   => VuloMail()->version,
				'vulocloud_url'    => VULOMAIL_VULOCLOUD_URL,
				'vulocloud_org_id' => VULOMAIL_VULOCLOUD_ORGANIZATION_ID,
				'rest_namespace'   => VuloMail()->rest_namespace,
				'plugin_label'     => 'VuloMail',
				'plugin_base'      => VuloMail()->plugin_base,
			)
		);
	}
}
