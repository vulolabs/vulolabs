<?php
namespace VuloPilot\Content\Rest;

use VuloPilot\Utill\ScanRepository;
use VuloPilot\TechnicalSeo\Scanners\BrokenImagesScanner;
use VuloPilot\TechnicalSeo\Scanners\BrokenLinksScanner;

defined( 'ABSPATH' ) || exit;

/**
 * `GET /broken-links/stats`.
 *
 * @since 1.0.0
 */
class BrokenLinksStats extends \WP_REST_Controller {

	/**
	 * @var string
	 */
	protected $rest_base = 'broken-links';

	/**
	 * @inheritDoc
	 */
	public function register_routes() {
		register_rest_route(
			VuloPilot()->rest_namespace,
			'/' . $this->rest_base . '/stats',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_stats' ),
					'permission_callback' => array( $this, 'get_items_permissions_check' ),
				),
			)
		);
	}

	/**
	 * Same manage_options gate every other VuloPilot REST route uses.
	 *
	 * @param \WP_REST_Request $request Full request object.
	 * @return bool
	 */
	public function get_items_permissions_check( $request ) {
		return current_user_can( 'manage_options' );
	}

	/**
	 * @return \WP_REST_Response
	 */
	public function get_stats() {
		return rest_ensure_response(
			array(
				'links'    => $this->read_stats( BrokenLinksScanner::STATS_OPTION ),
				'images'   => $this->read_stats( BrokenImagesScanner::STATS_OPTION ),
				'last_run' => ( new ScanRepository() )->get_latest_completed( array( 'broken-links', 'broken-images' ) ),
			)
		);
	}

	/**
	 * @param string $option_name One of the two scanners' own STATS_OPTION constants.
	 * @return array `checked_at` is null.
	 */
	private function read_stats( string $option_name ): array {
		$stats = get_option( $option_name, array() );

		return array(
			'pages_scanned' => (int) ( $stats['pages_scanned'] ?? 0 ),
			'links_checked' => (int) ( $stats['links_checked'] ?? 0 ),
			'healthy_count' => (int) ( $stats['healthy_count'] ?? 0 ),
			'checked_at'    => isset( $stats['checked_at'] ) ? (int) $stats['checked_at'] : null,
		);
	}
}
