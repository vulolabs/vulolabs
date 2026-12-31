<?php
/**
 * PageSpeedRepository class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Performance;

use VuloPilot\Utill\RepositoryUtil;


defined( 'ABSPATH' ) || exit;

/**
 * Persistence for `vulopilot_page_speed`.
 *
 * @since 1.0.0
 */
class PageSpeedRepository extends RepositoryUtil {

	/**
	 * Columns find_all() accepts as exact-match filters.
	 *
	 * @var string[]
	 */
	protected array $filterable_columns = array( 'page_type', 'status' );

	/**
	 * Columns an incoming `search` arg is LIKE-matched against.
	 *
	 * @var string[]
	 */
	protected array $searchable_columns = array( 'title', 'url' );

	/** Score, inclusive, at/above which a page counts as "Good". */
	public const SCORE_GOOD = 80;

	/** Score, inclusive, at/above which a page counts as "Needs Improvement" rather than "Poor". */
	public const SCORE_NEEDS_IMPROVEMENT = 50;

	/** Score, exclusive upper bound, below which a "Poor" page also counts as "Very Slow". */
	public const SCORE_VERY_SLOW = 25;

	/**
	 * CoreUtill::TABLES key this repository owns.
	 *
	 * @inheritDoc
	 */
	protected function get_table_key(): string {
		return 'page_speed';
	}

	/**
	 * Replaces any existing row for this URL with a fresh one.
	 *
	 * @param array $data Row data, must include 'url'.
	 * @return int New row id.
	 */
	public function replace_for_url( array $data ): int {
		global $wpdb;

		$wpdb->delete( $this->get_table(), array( 'url' => $data['url'] ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

		return $this->insert( $data );
	}

	/**
	 * Deletes rows whose URL isn't in the given list of current pages.
	 *
	 * @param string[] $current_urls Real URLs the latest scan enumerated.
	 * @return void
	 */
	public function delete_missing( array $current_urls ): void {
		global $wpdb;

		if ( empty( $current_urls ) ) {
			return;
		}

		$placeholders = implode( ', ', array_fill( 0, count( $current_urls ), '%s' ) );

		$wpdb->query( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare( // phpcs:ignore WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber -- the table and optional filters are picked from fixed literals and every value is a bound placeholder; only the placeholder count varies at runtime.
				"DELETE FROM %i WHERE url NOT IN ({$placeholders})", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare
				$this->get_table(),
				...$current_urls
			)
		);
	}

	/**
	 * Counts by score band, plus average desktop and mobile scores.
	 *
	 * @return array
	 */
	public function get_summary(): array {
		global $wpdb;

		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT score, mobile_score, load_time_ms FROM %i', $this->get_table() ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

		$rows      = (array) $rows;
		$total     = count( $rows );
		$slow      = 0;
		$very_slow = 0;
		$needs     = 0;
		$good      = 0;

		$scores        = array();
		$mobile_scores = array();
		$load_times    = array();

		foreach ( $rows as $row ) {
			$score = null === $row['score'] ? null : (int) $row['score'];

			if ( null !== $score ) {
				if ( $score >= self::SCORE_GOOD ) {
					++$good;
				} elseif ( $score >= self::SCORE_NEEDS_IMPROVEMENT ) {
					++$needs;
				} else {
					++$slow;

					if ( $score < self::SCORE_VERY_SLOW ) {
						++$very_slow;
					}
				}

				$scores[] = $score;
			}

			if ( null !== $row['mobile_score'] ) {
				$mobile_scores[] = (int) $row['mobile_score'];
			}

			if ( null !== $row['load_time_ms'] ) {
				$load_times[] = (int) $row['load_time_ms'];
			}
		}

		$last_scanned_at = $wpdb->get_var( $wpdb->prepare( 'SELECT MAX(scanned_at) FROM %i', $this->get_table() ) ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

		return array(
			'total'             => $total,
			'slow'              => $slow,
			'very_slow'         => $very_slow,
			'needs_improvement' => $needs,
			'good'              => $good,
			'avg_score'         => $scores ? (int) round( array_sum( $scores ) / count( $scores ) ) : null,
			'avg_mobile_score'  => $mobile_scores ? (int) round( array_sum( $mobile_scores ) / count( $mobile_scores ) ) : null,
			'avg_load_time_ms'  => $load_times ? (int) round( array_sum( $load_times ) / count( $load_times ) ) : null,
			'last_scanned_at'   => $last_scanned_at ? $last_scanned_at : null,
		);
	}

	/**
	 * The real, deduplicated `main_issue` values across every scanned page.
	 *
	 * @param int $limit Real issues to return, ranked by how many pages they affect.
	 * @return array
	 */
	public function get_top_issues( int $limit = 10 ): array {
		global $wpdb;

		$rows = $wpdb->get_results( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare(
				"SELECT main_issue, COUNT(*) AS affected_pages FROM %i WHERE main_issue IS NOT NULL AND main_issue != '' GROUP BY main_issue ORDER BY affected_pages DESC LIMIT %d", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				$this->get_table(),
				$limit
			),
			ARRAY_A
		);

		return array_map(
			static fn( array $row ): array => array(
				'issue'          => (string) $row['main_issue'],
				'affected_pages' => (int) $row['affected_pages'],
			),
			$rows ? $rows : array()
		);
	}
}
