<?php
namespace VuloPilot\AiAssistant\Rest;

use VuloPilot\AiAssistant\AiHistoryRepository;

defined( 'ABSPATH' ) || exit;

/**
 * Fetches `/ai-history`, backing src/pages/AIAssistant/AIAssistant.tsx's table.
 *
 * @since 1.0.0
 */
class AiHistory extends \WP_REST_Controller {

	/**
	 * @var string
	 */
	protected $rest_base = 'ai-history';

	/**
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
	 * @inheritDoc
	 */
	public function get_items_permissions_check( $request ) {
		return current_user_can( 'manage_options' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_items( $request ) {
		$repository = new AiHistoryRepository();

		$result                  = $repository->find_all(
			array(
				'page'     => absint( $request->get_param( 'page' ) ) ? absint( $request->get_param( 'page' ) ) : 1,
				'per_page' => absint( $request->get_param( 'per_page' ) ) ? absint( $request->get_param( 'per_page' ) ) : 20,
				'status'   => sanitize_key( (string) $request->get_param( 'status' ) ),
				'search'   => sanitize_text_field( (string) $request->get_param( 'search' ) ),
				'orderby'  => sanitize_key( (string) $request->get_param( 'orderby' ) ),
				'order'    => sanitize_key( (string) $request->get_param( 'order' ) ),
			)
		);
		$result['status_counts'] = $repository->get_status_counts();

		return rest_ensure_response( $result );
	}
}
