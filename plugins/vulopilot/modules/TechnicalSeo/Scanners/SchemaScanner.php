<?php
/**
 * SchemaScanner class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\TechnicalSeo\Scanners;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags a homepage with no JSON-LD structured data at all.
 *
 * @since 1.0.0
 */
class SchemaScanner extends ScannerUtil {

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'schema';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Schema', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'schema';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		$settings = wp_parse_args( get_option( \VuloPilot\Utill::VULOPILOT_SETTINGS_KEY, array() ), \VuloPilot\Utill::VULOPILOT_SETTINGS_DEFAULTS );

		if ( empty( $settings['content_search_scans']['schema']['enable'] ) ) {
			return array();
		}

		$findings = array();
		$response = wp_remote_get(
			home_url( '/' ),
			array(
				'timeout'   => 10,
				'sslverify' => false,
			)
		);

		if ( is_wp_error( $response ) ) {
			return $findings;
		}

		$body = wp_remote_retrieve_body( $response );

		if ( '' === $body || false !== stripos( $body, 'application/ld+json' ) ) {
			return $findings;
		}

		$findings[] = new Finding(
			__( 'No structured data (JSON-LD) found on the homepage', 'vulopilot' ),
			Severity::INFO,
			$this->get_category(),
			__( 'Structured data helps search engines understand and display rich results for this site. Neither the active theme nor any active plugin appears to be outputting any.', 'vulopilot' ),
			'url',
			home_url( '/' )
		);

		return $findings;
	}
}
