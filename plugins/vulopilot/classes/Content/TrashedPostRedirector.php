<?php
/**
 * TrashedPostRedirector class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Content;

use VuloLabs\Engagement\Engagement;
use VuloPilot\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * Queues a one-time admin notice, via the shared Engagement Framework, when a post/page is trashed, pointing to the Redirects tab to add one manually rather than guessing a target.
 *
 * @since 3.0.0
 */
class TrashedPostRedirector {

	/**
	 * Option holding pending "add a redirect?" notices, keyed by post id.
	 *
	 * @var string
	 */
	private const NOTICES_OPTION = 'vulopilot_trash_redirect_notices';

	/** TrashedPostRedirector constructor. */
	public function __construct() {
		add_action( 'wp_trash_post', array( $this, 'maybe_queue_notice' ) );
		add_action( 'init', array( $this, 'request_notices' ) );
	}

	/**
	 * Queues a one-time notice for the just-trashed post, if it had a real, previously-public URL worth offering a redirect for.
	 *
	 * @param int $post_id Post id being trashed.
	 * @return void
	 */
	public function maybe_queue_notice( int $post_id ): void {
		if ( empty( Utill::get_setting( 'enable_redirect_manager' ) ) ) {
			return;
		}

		$post = get_post( $post_id );

		if ( ! $post || 'publish' !== $post->post_status || ! is_post_type_viewable( $post->post_type ) ) {
			return;
		}

		$source_path = RedirectRepository::normalize_path( (string) wp_parse_url( get_permalink( $post ), PHP_URL_PATH ) );

		if ( '' === $source_path || '/' === $source_path ) {
			return;
		}

		$notices             = get_option( self::NOTICES_OPTION, array() );
		$notices             = is_array( $notices ) ? $notices : array();
		$notices[ $post_id ] = array(
			'title'       => get_the_title( $post ),
			'source_path' => $source_path,
		);
		update_option( self::NOTICES_OPTION, $notices, false );
	}

	/**
	 * Requests one Engagement Framework notice per pending entry, linking to the Redirects tab. Prunes entries the framework already recorded as dismissed.
	 *
	 * @return void
	 */
	public function request_notices(): void {
		if ( ! is_admin() || ! current_user_can( 'edit_posts' ) || ! class_exists( Engagement::class ) ) {
			return;
		}

		$notices = get_option( self::NOTICES_OPTION, array() );

		if ( empty( $notices ) || ! is_array( $notices ) ) {
			return;
		}

		$engagement    = Engagement::instance();
		$redirects_url = admin_url( 'admin.php?page=vulopilot#&tab=seo-visibility&subtab=redirects' );
		$pruned        = false;

		foreach ( $notices as $post_id => $notice ) {
			$notice_id = 'vulopilot_trash_redirect_' . $post_id;

			if ( 'dismissed' === ( $engagement->storage->get_notice_state( $notice_id )['status'] ?? '' ) ) {
				unset( $notices[ $post_id ] );
				$pruned = true;
				continue;
			}

			$engagement->notices->request(
				array(
					'kind'    => 'notice',
					'id'      => $notice_id,
					'type'    => 'operational',
					'source'  => 'vulopilot',
					'content' => array(
						/* translators: %s: deleted page/post title. */
						'title'       => sprintf( __( '"%s" has been deleted', 'vulopilot' ), $notice['title'] ),
						/* translators: %s: the deleted post's old URL path. */
						'description' => sprintf( __( "VuloPilot doesn't redirect it automatically - if %s is still linked to elsewhere or indexed by search engines, you can add a redirect for it.", 'vulopilot' ), $notice['source_path'] ),
					),
					'actions' => array(
						array(
							'id'    => 'add_redirect',
							'label' => __( 'Add a redirect', 'vulopilot' ),
							'type'  => 'url',
							'url'   => $redirects_url,
						),
						array(
							'id'    => 'dismiss',
							'label' => __( 'Dismiss', 'vulopilot' ),
							'type'  => 'dismiss',
						),
					),
				)
			);
		}

		if ( $pruned ) {
			update_option( self::NOTICES_OPTION, $notices, false );
		}
	}
}
