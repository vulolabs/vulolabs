<?php
/**
 * NotFoundLogRepository class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Content;

use VuloPilot\Utill\RepositoryUtil;


defined( 'ABSPATH' ) || exit;

/**
 * Persistence for vulopilot_not_found_logs.
 *
 * @since 1.0.0
 */
class NotFoundLogRepository extends RepositoryUtil {

	/**
	 * Columns find_all() may filter on.
	 *
	 * @var string[]
	 */
	protected array $filterable_columns = array( 'is_system' );

	/**
	 * Columns an incoming `search` arg is matched against.
	 *
	 * @var string[]
	 */
	protected array $searchable_columns = array( 'requested_path' );

	/**
	 * CoreUtill::TABLES key this repository owns.
	 *
	 * @inheritDoc
	 */
	protected function get_table_key(): string {
		return 'not_found_log';
	}

	/**
	 * Looks up a 404 log row by its exact requested path.
	 *
	 * @param string $requested_path Already-normalized path.
	 * @return array|null
	 */
	public function find_by_requested_path( string $requested_path ): ?array {
		global $wpdb;

		$row = $wpdb->get_row(  // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching  -- {$this->get_table()}/$table-style variables here are always this plugin's own hardcoded table name(s), never user input; dynamic placeholder counts (IN (...) lists, optional WHERE fragments) are sized correctly at runtime, just not statically visible to this sniff.
			$wpdb->prepare( 'SELECT * FROM %i WHERE requested_path = %s', $this->get_table(), $requested_path ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			ARRAY_A
		);

		return $row ? $row : null;
	}

	/**
	 * Records one 404 visit.
	 *
	 * @param string      $requested_path Already-normalized path.
	 * @param string|null $referrer       The visit's HTTP referrer, if any.
	 * @param bool        $is_system      True for a theme/plugin/core-file or static-asset path.
	 * @return void
	 */
	public function log_or_increment( string $requested_path, ?string $referrer, bool $is_system = false ): void {
		$existing = $this->find_by_requested_path( $requested_path );

		if ( $existing ) {
			$this->update(
				(int) $existing['id'],
				array(
					'hit_count'    => (int) $existing['hit_count'] + 1,
					'referrer'     => $referrer,
					'last_seen_at' => current_time( 'mysql' ),
					// $is_system is recomputed the same way from the same path every time, not user/environment-dependent.
					'is_system'    => $is_system ? 1 : 0,
					// 'first_referrer' is intentionally left untouched - it records where this 404 was FIRST seen, not the most recent referrer.
				)
			);

			return;
		}

		$this->insert(
			array(
				'requested_path'  => $requested_path,
				'referrer'        => $referrer,
				'first_referrer'  => $referrer,
				'hit_count'       => 1,
				'last_seen_at'    => current_time( 'mysql' ),
				'is_system'       => $is_system ? 1 : 0,
			)
		);
	}

	/**
	 * Counts published posts/pages whose content links to the given path - the "No. of all inlinks" figure.
	 *
	 * @param string $requested_path Already-normalized path (e.g. "/old-page").
	 * @return int
	 */
	public function count_inlinks_for_path( string $requested_path ): int {
		global $wpdb;

		if ( '' === $requested_path ) {
			return 0;
		}

		$home_url = untrailingslashit( home_url() );
		$needles  = array_unique(
			array(
				$requested_path,
				untrailingslashit( $requested_path ) . '/',
				$home_url . $requested_path,
				$home_url . untrailingslashit( $requested_path ) . '/',
			)
		);

		$where_values = array( 'publish' );
		$like_clauses = array();

		foreach ( $needles as $needle ) {
			$like_clauses[] = 'post_content LIKE %s';
			$where_values[] = '%' . $wpdb->esc_like( 'href="' . $needle . '"' ) . '%';
		}

		$sql = $wpdb->prepare( // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared -- the IN()-free query below is built from a fixed count of %s placeholders, all bound via $where_values.
			"SELECT COUNT(*) FROM {$wpdb->posts} WHERE post_status = %s AND post_type IN ( 'post', 'page' ) AND ( " . implode( ' OR ', $like_clauses ) . ' )', // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- $wpdb->posts is WordPress' own core table property, never user input.
			...$where_values
		);

		return (int) $wpdb->get_var( $sql ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- the query above is prepared.
	}
}
