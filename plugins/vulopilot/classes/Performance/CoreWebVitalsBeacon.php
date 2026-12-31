<?php
namespace VuloPilot\Performance;

use VuloPilot\Performance\CoreWebVitalsRepository;

defined( 'ABSPATH' ) || exit;

/**
 * Loads the Core Web Vitals beacon on front-end pages.
 *
 * @since 1.0.0
 */
class CoreWebVitalsBeacon {

	private const CLEANUP_HOOK = 'vulopilot_cwv_cleanup';

	private const RETENTION_DAYS = 28;

	/** CoreWebVitalsBeacon constructor. */
	public function __construct() {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_beacon_script' ) );
		add_action( 'init', array( $this, 'ensure_cleanup_scheduled' ) );
		add_action( self::CLEANUP_HOOK, array( $this, 'run_cleanup' ) );
	}

	/**
	 * @return void
	 */
	public function enqueue_beacon_script(): void {
		// Only sample real content pages, not attachment/404/search views.
		if ( is_admin() || is_attachment() || is_404() || is_search() ) {
			return;
		}

		wp_enqueue_script(
			'vulopilot-performance-vitals-beacon',
			VuloPilot()->plugin_url . 'assets/js/public/vulopilot-performance-vitals-beacon.min.js',
			array(),
			VuloPilot()->version,
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);

		wp_localize_script(
			'vulopilot-performance-vitals-beacon',
			'vulopilotCwvBeacon',
			array(
				'endpoint' => untrailingslashit( get_rest_url() ) . '/' . VuloPilot()->rest_namespace . '/performance-vitals-beacon',
			)
		);
	}

	/**
	 * Schedules the daily cleanup event if it isn't already scheduled.
	 *
	 * @return void
	 */
	public function ensure_cleanup_scheduled(): void {
		if ( ! wp_next_scheduled( self::CLEANUP_HOOK ) ) {
			wp_schedule_event( time(), 'daily', self::CLEANUP_HOOK );
		}
	}

	/**
	 * @return void
	 */
	public function run_cleanup(): void {
		( new CoreWebVitalsRepository() )->delete_older_than( self::RETENTION_DAYS );
	}
}
