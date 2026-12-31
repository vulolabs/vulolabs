<?php
/**
 * DuplicateContentScanner class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\TechnicalSeo\Scanners;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags published posts/pages that share an identical title with at least one other post.
 *
 * @since 1.0.0
 */
class DuplicateContentScanner extends ScannerUtil {

	/** How many of the most recently modified posts/pages to consider. */
	private const BATCH_SIZE = 200;

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'duplicate-content';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Duplicate Content', 'vulopilot' );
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

		// Flat, standalone key - Settings → Scanning → SEO & Content → "Titles & meta".
		if ( empty( $settings['flag_duplicate_titles'] ) ) {
			return array();
		}

		global $wpdb;

		$findings = array();

		$duplicate_titles = $wpdb->get_col(  // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching  -- {$this->get_table()}/$table-style variables here are always this plugin's own hardcoded table name(s), never user input; dynamic placeholder counts (IN (...) lists, optional WHERE fragments) are sized correctly at runtime, just not statically visible to this sniff.
			$wpdb->prepare(
				"SELECT post_title FROM (
                    SELECT post_title FROM {$wpdb->posts}
                    WHERE post_status = 'publish' AND post_type IN ('post', 'page')
                    ORDER BY post_modified DESC
                    LIMIT %d
                ) AS recent_posts
                GROUP BY post_title
                HAVING COUNT(*) > 1", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				self::BATCH_SIZE
			)
		);

		foreach ( (array) $duplicate_titles as $title ) {
			if ( '' === trim( (string) $title ) ) {
				continue; // An empty/untitled draft-like title isn't a meaningful duplicate.
			}

			// ORDER BY ID is load-bearing, not cosmetic.
			$matching_ids = $wpdb->get_col(  // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching  -- {$this->get_table()}/$table-style variables here are always this plugin's own hardcoded table name(s), never user input; dynamic placeholder counts (IN (...) lists, optional WHERE fragments) are sized correctly at runtime, just not statically visible to this sniff.
				$wpdb->prepare(
					"SELECT ID FROM {$wpdb->posts} WHERE post_title = %s AND post_status = 'publish' AND post_type IN ('post', 'page') ORDER BY ID ASC", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
					$title
				)
			);

			$findings[] = new Finding(
				sprintf(
					/* translators: 1: the duplicated title, 2: number of posts sharing it. */
					__( 'Duplicate title used by %2$d posts: %1$s', 'vulopilot' ),
					$title,
					count( $matching_ids )
				),
				Severity::MEDIUM,
				$this->get_category(),
				__( 'Multiple published posts share this exact title, which can split search ranking signal between them or confuse which one search engines show.', 'vulopilot' ),
				'post',
				implode( ',', $matching_ids ),
				array( 'post_ids' => array_map( 'intval', $matching_ids ) )
			);
		}

		return $findings;
	}
}
