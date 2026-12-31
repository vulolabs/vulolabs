<?php
/**
 * GeoFaqOpportunityScanner class file.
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
 * Flags long-form published posts/pages with no question-phrased heading anywhere in the content.
 *
 * @since 1.0.0
 */
class GeoFaqOpportunityScanner extends ScannerUtil implements TracksScannedObjectsInterface {

	use ScannedPostsTrait;

	private const BATCH_SIZE              = 50;
	private const MIN_WORD_COUNT_TO_CHECK = 300;

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'geo-faq-opportunity';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'FAQ Opportunities', 'vulopilot' );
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

			$word_count = str_word_count( wp_strip_all_tags( $post->post_content ) );

			if ( $word_count < self::MIN_WORD_COUNT_TO_CHECK ) {
				continue;
			}

			if ( preg_match( '/<h[2-6][^>]*>[^<]*\?\s*<\/h[2-6]>/i', $post->post_content ) ) {
				continue;
			}

			$findings[] = new Finding(
				sprintf(
					/* translators: %s is the post/page title. */
					__( 'No FAQ-style questions found: %s', 'vulopilot' ),
					get_the_title( $post )
				),
				Severity::LOW,
				$this->get_category(),
				__( 'AI answer engines frequently lift direct question/answer pairs into their responses. Content with no question-phrased headings is less likely to be cited this way.', 'vulopilot' ),
				'post',
				(string) $post->ID,
				array(
					'word_count'      => $word_count,
					'faq_opportunity' => true,
				)
			);
		}

		return $findings;
	}
}
