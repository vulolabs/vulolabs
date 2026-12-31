<?php
namespace VuloPilot\SeoVisibility\Rest;

use VuloPilot\SeoVisibility\OnPageAnalyzer;
use VuloPilot\SeoVisibility\PostSeoMetaFields;

defined( 'ABSPATH' ) || exit;

/**
 * `POST /post-seo/{id}/analyze`.
 *
 * @since 1.0.0
 */
class PostSeo extends \WP_REST_Controller {

	/**
	 * @var string
	 */
	protected $rest_base = 'post-seo';

	/**
	 * Registers POST /post-seo/{id}/analyze.
	 *
	 * @inheritDoc
	 */
	public function register_routes() {
		register_rest_route(
			VuloPilot()->rest_namespace,
			'/' . $this->rest_base . '/(?P<id>\d+)/analyze',
			array(
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'analyze_item' ),
					'permission_callback' => array( $this, 'edit_post_permissions_check' ),
				),
			)
		);
	}

	/**
	 * Only the post's own author/editor may use its analysis endpoint.
	 *
	 * @param \WP_REST_Request $request Full request object.
	 * @return bool
	 */
	public function edit_post_permissions_check( $request ) {
		return current_user_can( 'edit_post', absint( $request->get_param( 'id' ) ) );
	}

	/**
	 * Runs OnPageAnalyzer against the editor's current.
	 *
	 * @param \WP_REST_Request $request Full request object.
	 * @return \WP_REST_Response
	 */
	public function analyze_item( $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			$body = array();
		}

		$post_id = absint( $request->get_param( 'id' ) );
		$post    = get_post( $post_id );

		$results = ( new OnPageAnalyzer() )->analyze(
			array(
				'title'         => (string) ( $body['title'] ?? ( $post ? $post->post_title : '' ) ),
				'content'       => (string) ( $body['content'] ?? ( $post ? $post->post_content : '' ) ),
				'excerpt'       => (string) ( $body['excerpt'] ?? ( $post ? $post->post_excerpt : '' ) ),
				'slug'          => (string) ( $body['slug'] ?? ( $post ? $post->post_name : '' ) ),
				'focus_keyword' => (string) ( $body['focus_keyword'] ?? get_post_meta( $post_id, PostSeoMetaFields::META_KEYS['focus_keyword'], true ) ),
			)
		);

		return rest_ensure_response( array( 'results' => $results ) );
	}
}
