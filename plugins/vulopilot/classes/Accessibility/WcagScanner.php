<?php
namespace VuloPilot\Accessibility;

use VuloPilot\Utill\TracksScannedObjectsInterface;
use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;
use VuloPilot\Utill\ScannedPostsTrait;

defined( 'ABSPATH' ) || exit;

/**
 * "WCAG Scanner" (readme.txt Phase 8) - flags links whose entire visible text is a generic.
 *
 * @since 1.0.0
 */
class WcagScanner extends ScannerUtil implements TracksScannedObjectsInterface {

	use ScannedPostsTrait;

	/** How many of the most recently published posts/pages to check per run. */
	private const BATCH_SIZE = 50;

	/**
	 * A link's entire visible text matching one of these exactly - not merely containing it.
	 *
	 * @var string[]
	 */
	private const AMBIGUOUS_PHRASES = array(
		'click here',
		'here',
		'read more',
		'learn more',
		'more',
		'this link',
		'link',
	);

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'wcag-scanner';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'WCAG Scanner', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'accessibility';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		$settings = wp_parse_args( get_option( \VuloPilot\Utill::VULOPILOT_SETTINGS_KEY, array() ), \VuloPilot\Utill::VULOPILOT_SETTINGS_DEFAULTS );

		if ( empty( $settings['enable_wcag_scanner'] ) ) {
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
			)
		);

		foreach ( $posts as $post ) {
			$this->mark_post_scanned( $post->ID );

			$count = $this->count_ambiguous_links( $post->post_content );

			if ( 0 === $count ) {
				continue;
			}

			$findings[] = new Finding(
				sprintf(
					/* translators: 1: number of ambiguous links, 2: the post/page title. */
					__( '%1$d link(s) with generic, out-of-context text: %2$s', 'vulopilot' ),
					$count,
					get_the_title( $post )
				),
				Severity::LOW,
				$this->get_category(),
				__( 'A link reading only "click here" or "read more" makes no sense out of context - screen reader users who navigate by a page\'s link list can\'t tell them apart. Link text should describe its own destination (WCAG 2.4.4).', 'vulopilot' ),
				'post',
				(string) $post->ID,
				array( 'ambiguous_link_count' => $count ),
				'generic-link-text'
			);
		}

		return $findings;
	}

	/**
	 * @param string $content Raw post_content HTML.
	 * @return int Number of a elements whose entire visible text is one of AMBIGUOUS_PHRASES.
	 */
	private function count_ambiguous_links( string $content ): int {
		if ( ! preg_match_all( '/<a\b[^>]*>(.*?)<\/a>/is', $content, $matches ) ) {
			return 0;
		}

		$ambiguous = 0;

		foreach ( $matches[1] as $link_text ) {
			$text = strtolower( trim( wp_strip_all_tags( $link_text ) ) );

			if ( in_array( $text, self::AMBIGUOUS_PHRASES, true ) ) {
				++$ambiguous;
			}
		}

		return $ambiguous;
	}
}
