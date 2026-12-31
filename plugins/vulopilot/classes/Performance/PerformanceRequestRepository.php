<?php
/**
 * PerformanceRequestRepository class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Performance;

use VuloPilot\Utill\RepositoryUtil;


defined( 'ABSPATH' ) || exit;

/**
 * Persistence for `vulopilot_performance_samples`.
 *
 * @since 1.0.0
 */
class PerformanceRequestRepository extends RepositoryUtil {

	/** This repository's `sample_type` in the shared `vulopilot_performance_samples` table. */
	private const SAMPLE_TYPE = 'request';

	/**
	 * CoreUtill::TABLES key this repository owns.
	 *
	 * @inheritDoc
	 */
	/**
	 * @inheritDoc
	 */
	public function insert( array $data ): int {
		$data['sample_type'] = self::SAMPLE_TYPE;

		return parent::insert( $data );
	}

	protected function get_table_key(): string {
		return 'performance_sample';
	}

	/**
	 * @return array
	 */
	public function get_realtime_stats(): array {
		global $wpdb;

		$table = $this->get_table();

		$avg_response_time_ms = $wpdb->get_var( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare(
				'SELECT AVG(response_time_ms) FROM %i WHERE sample_type = %s AND created_at >= %s',
				$table, // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				self::SAMPLE_TYPE,
				gmdate( 'Y-m-d H:i:s', time() - HOUR_IN_SECONDS )
			)
		);

		$page_views_last_5_min = (int) $wpdb->get_var( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE sample_type = %s AND created_at >= %s',
				$table, // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				self::SAMPLE_TYPE,
				gmdate( 'Y-m-d H:i:s', time() - 5 * MINUTE_IN_SECONDS )
			)
		);

		$samples_last_hour = (int) $wpdb->get_var( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE sample_type = %s AND created_at >= %s',
				$table, // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				self::SAMPLE_TYPE,
				gmdate( 'Y-m-d H:i:s', time() - HOUR_IN_SECONDS )
			)
		);

		return array(
			'avg_response_time_ms'  => null !== $avg_response_time_ms ? (int) round( (float) $avg_response_time_ms ) : null,
			'page_views_last_5_min' => $page_views_last_5_min,
			'samples_last_hour'     => $samples_last_hour,
		);
	}

	/**
	 * Deletes rows older than the given retention window.
	 *
	 * @param int $days Retention window, in days.
	 * @return void
	 */
	public function delete_older_than( int $days ): void {
		global $wpdb;

		$wpdb->query( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare(
				'DELETE FROM %i WHERE sample_type = %s AND created_at < %s',
				$this->get_table(), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				self::SAMPLE_TYPE,
				gmdate( 'Y-m-d H:i:s', time() - $days * DAY_IN_SECONDS )
			)
		);
	}
}
