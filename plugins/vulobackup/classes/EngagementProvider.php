<?php
/**
 * EngagementProvider class file.
 *
 * @package VuloBackup
 */

namespace VuloBackup;

defined( 'ABSPATH' ) || exit;

use VuloLabs\Engagement\Engagement;
use VuloLabs\Engagement\VuloCloudTracker;

/**
 * Registers VuloBackup as a consumer of the shared Engagement Framework's telemetry opt-in.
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

		add_action( 'vulobackup_loaded', array( $this, 'register' ) );
	}

	/**
	 * Register this plugin with the shared framework and its opt-in usage telemetry.
	 */
	public function register() {
		Engagement::instance()->register_provider( 'vulobackup', VuloBackup()->rest_namespace );

		new VuloCloudTracker(
			array(
				'plugin_id'        => 'vulobackup',
				'plugin_version'   => VuloBackup()->version,
				'vulocloud_url'    => VULOBACKUP_VULOCLOUD_URL,
				'vulocloud_org_id' => VULOBACKUP_VULOCLOUD_ORGANIZATION_ID,
				'rest_namespace'   => VuloBackup()->rest_namespace,
				'plugin_label'     => 'VuloBackup',
				'plugin_base'      => VuloBackup()->plugin_base,
			)
		);
	}
}
