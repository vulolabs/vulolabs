<?php
/**
 * GeoEeatSignalsScanner class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\GeoAnalysis\Scanners;

use VuloPilot\Utill\TracksScannedObjectsInterface;
use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;
use VuloPilot\Utill\ScannedPostsTrait;

defined( 'ABSPATH' ) || exit;

/**
 * Flags published posts/pages showing neither of two real.
 *
 * @since 1.0.0
 */
class GeoEeatSignalsScanner extends ScannerUtil implements TracksScannedObjectsInterface {

	use ScannedPostsTrait;

	private const BATCH_SIZE = 50;

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'geo-eeat-signals';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'EEAT Signals', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'geo';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		$findings = array();
		$posts    = get_posts(
			array(
				'post_type'      => array( 'post', 'page' ),
				'post_status'    => 'publish',
				'posts_per_page' => self::BATCH_SIZE,
				'orderby'        => 'modified',
				'order'          => 'DESC',
			)
		);

		foreach ( $posts as $post ) {
			$this->mark_post_scanned( $post->ID );

			$has_bio          = '' !== trim( (string) get_the_author_meta( 'description', $post->post_author ) );
			$has_been_updated = strtotime( $post->post_modified ) > strtotime( $post->post_date );

			if ( $has_bio || $has_been_updated ) {
				continue;
			}

			$findings[] = new Finding(
				sprintf(
					/* translators: %s is the post/page title. */
					__( 'No EEAT signals found: %s', 'vulopilot' ),
					get_the_title( $post )
				),
				Severity::LOW,
				$this->get_category(),
				__( 'This content has no author bio and has never been updated since it was first published - two of the clearest signals AI engines use to judge expertise and trustworthiness are both missing.', 'vulopilot' ),
				'post',
				(string) $post->ID
			);
		}

		return $findings;
	}
}
