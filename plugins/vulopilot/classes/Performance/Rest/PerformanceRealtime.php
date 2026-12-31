<?php
namespace VuloPilot\Performance\Rest;

use VuloPilot\Performance\PerformanceRequestRepository;

defined( 'ABSPATH' ) || exit;

/**
 * `GET /performance-realtime` - backs the Overview's RealTimeMonitoringCard.tsx.
 *
 * @since 1.0.0
 */
class PerformanceRealtime extends \WP_REST_Controller {

	/**
	 * REST base for this controller's routes.
	 *
	 * @var string
	 */
	protected $rest_base = 'performance-realtime';

	/**
	 * Registers GET /performance-realtime.
	 *
	 * @inheritDoc
	 */
	public function register_routes() {
		register_rest_route(
			VuloPilot()->rest_namespace,
			'/' . $this->rest_base,
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_items' ),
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
	 * @param \WP_REST_Request $request Full request object.
	 * @return \WP_REST_Response
	 */
	public function get_items( $request ) {
		return rest_ensure_response( ( new PerformanceRequestRepository() )->get_realtime_stats() );
	}
}
