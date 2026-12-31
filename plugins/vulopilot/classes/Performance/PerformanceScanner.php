<?php
namespace VuloPilot\Performance;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags an oversized autoloaded-options footprint.
 *
 * @since 1.0.0
 */
class PerformanceScanner extends ScannerUtil {

	/** Autoloaded-options size, in bytes, above which this is worth flagging. */
	private const AUTOLOAD_SIZE_THRESHOLD_BYTES = 1_000_000;

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'performance';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Performance', 'vulopilot' );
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
		global $wpdb;

		$findings = array();

        // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
		$autoload_bytes = (int) $wpdb->get_var(
			"SELECT SUM(LENGTH(option_value)) FROM {$wpdb->options} WHERE autoload = 'yes'"
		);

		if ( $autoload_bytes > self::AUTOLOAD_SIZE_THRESHOLD_BYTES ) {
			$findings[] = new Finding(
				sprintf(
					/* translators: %s is a formatted byte size, e.g. "1.4 MB". */
					__( 'Autoloaded options are %s', 'vulopilot' ),
					size_format( $autoload_bytes )
				),
				Severity::MEDIUM,
				$this->get_category(),
				__( 'Autoloaded options are loaded into memory on every page request. A large autoload footprint slows down every request site-wide.', 'vulopilot' ),
				'table',
				$wpdb->options,
				array(
					'autoload_bytes'  => $autoload_bytes,
					'recommended_fix' => array(
						__( 'Identify large autoloaded options with a query monitor or plugin (e.g. Query Monitor).', 'vulopilot' ),
						__( 'Set autoload to "no" for large, non-critical options in the wp_options table.', 'vulopilot' ),
						__( 'Remove leftover options from plugins you\'ve since deactivated or deleted.', 'vulopilot' ),
						__( 'Re-run this scan to confirm the autoloaded size has dropped.', 'vulopilot' ),
					),
				)
			);
		}

		return $findings;
	}
}
