<?php
namespace VuloPilot\SiteHealth;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags a high total active-plugin count - a simple, defensible.
 *
 * @since 1.0.0
 */
class HeavyPluginsScanner extends ScannerUtil {

	/** Active plugin count above which this is worth flagging. */
	private const ACTIVE_PLUGIN_THRESHOLD = 40;

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'heavy-plugins';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Heavy Plugins', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'performance';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		$active_plugins = (array) get_option( 'active_plugins', array() );
		$plugin_count   = count( $active_plugins );

		if ( $plugin_count <= self::ACTIVE_PLUGIN_THRESHOLD ) {
			return array();
		}

		return array(
			new Finding(
				sprintf(
					/* translators: %d is the number of active plugins. */
					__( '%d active plugins', 'vulopilot' ),
					$plugin_count
				),
				Severity::LOW,
				$this->get_category(),
				__( 'A large number of active plugins increases the odds of conflicts and can slow down every admin and frontend request.', 'vulopilot' ),
				'table',
				'active_plugins',
				array(
					'plugin_count'    => $plugin_count,
					'recommended_fix' => array(
						__( 'Audit your active plugins and deactivate any that are unused or redundant.', 'vulopilot' ),
						__( 'Look for plugins that duplicate functionality (e.g. two SEO plugins) and keep only one.', 'vulopilot' ),
						__( 'Check each plugin\'s own performance impact with Query Monitor before deciding to keep it.', 'vulopilot' ),
						__( 'Consider a multi-feature plugin instead of several single-purpose ones where it makes sense.', 'vulopilot' ),
					),
				),
				'active-plugin-count'
			),
		);
	}
}
