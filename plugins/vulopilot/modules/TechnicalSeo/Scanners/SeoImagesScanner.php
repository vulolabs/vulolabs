<?php
/**
 * SeoImagesScanner class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\TechnicalSeo\Scanners;

use VuloPilot\Utill\TracksScannedObjectsInterface;
use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;
use VuloPilot\Utill\ScannedPostsTrait;

defined( 'ABSPATH' ) || exit;

/**
 * Flags published posts/pages with no featured image set.
 *
 * @since 1.0.0
 */
class SeoImagesScanner extends ScannerUtil implements TracksScannedObjectsInterface {

	use ScannedPostsTrait;

	private const BATCH_SIZE = 50;

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'seo-images';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Featured Images', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'seo';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		$settings = wp_parse_args( get_option( \VuloPilot\Utill::VULOPILOT_SETTINGS_KEY, array() ), \VuloPilot\Utill::VULOPILOT_SETTINGS_DEFAULTS );

		if ( empty( $settings['flag_missing_featured_image'] ) ) {
			return array();
		}

		$findings = array();
		$posts    = get_posts(
			array(
				'post_type'      => array( 'post', 'page' ),
				'post_status'    => 'publish',
				'posts_per_page' => self::BATCH_SIZE,
				'orderby'        => 'modified',
				'order'          => 'DESC',
				'fields'         => 'ids',
			)
		);

		foreach ( $posts as $post_id ) {
			$this->mark_post_scanned( $post_id );

			if ( has_post_thumbnail( $post_id ) ) {
				continue;
			}

			$findings[] = new Finding(
				sprintf(
					/* translators: %s is the post/page title. */
					__( 'No featured image set: %s', 'vulopilot' ),
					get_the_title( $post_id )
				),
				Severity::LOW,
				$this->get_category(),
				__( 'A featured image is used as the preview image when this page is shared on social media or shown in some search result formats.', 'vulopilot' ),
				'post',
				(string) $post_id,
				array( 'missing_featured_image' => true )
			);
		}

		return $findings;
	}
}
