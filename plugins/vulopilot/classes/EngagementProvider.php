<?php
/**
 * EngagementProvider class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot;

defined( 'ABSPATH' ) || exit;

use VuloLabs\Engagement\Engagement;

/**
 * Registers VuloPilot as a provider of the shared Engagement Framework's admin notices.
 * VuloPilot already runs its own VuloCloud account/telemetry connection (AiAssistant\VuloCloudAccountConnection,
 * AiAssistant\SiteTelemetryReporter), so this only registers the notices channel - no VuloCloudTracker here.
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

		add_action( 'vulopilot_loaded', array( $this, 'register' ) );
	}

	/**
	 * Register this plugin with the shared framework.
	 */
	public function register() {
		Engagement::instance()->register_provider( 'vulopilot', VuloPilot()->rest_namespace );
	}
}
