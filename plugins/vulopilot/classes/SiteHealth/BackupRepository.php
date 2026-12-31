<?php
/**
 * BackupRepository class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\SiteHealth;

use VuloPilot\Utill\RepositoryUtil;


defined( 'ABSPATH' ) || exit;

/**
 * Persistence for `vulopilot_backups`.
 *
 * @since 1.0.0
 */
class BackupRepository extends RepositoryUtil {

	/**
	 * @var string[]
	 */
	protected array $filterable_columns = array( 'status', 'trigger_type' );

	/**
	 * @inheritDoc
	 */
	protected function get_table_key(): string {
		return 'backup';
	}

	/**
	 * The single most recent backup row of any status.
	 *
	 * @return array|null
	 */
	public function get_latest(): ?array {
		global $wpdb;

		$row = $wpdb->get_row( $wpdb->prepare( 'SELECT * FROM %i ORDER BY id DESC LIMIT 1', $this->get_table() ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- {$this->get_table()} is this plugin's own $wpdb-prefixed table name (RepositoryUtil::get_table()), not user input; no WHERE clause to prepare.

		return $row ? $row : null;
	}

	/**
	 * The single most recent successfully-completed backup row.
	 *
	 * @return array|null
	 */
	public function get_latest_completed(): ?array {
		global $wpdb;

		$row = $wpdb->get_row( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- {$this->get_table()} is this plugin's own table name, not user input.
			$wpdb->prepare( 'SELECT * FROM %i WHERE status = %s ORDER BY id DESC LIMIT 1', $this->get_table(), 'completed' ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			ARRAY_A
		);

		return $row ? $row : null;
	}

	/**
	 * Every completed backup row beyond the newest `$keep_count`.
	 *
	 * @param int $keep_count Real, current `backup_retention_count` setting value.
	 * @return array
	 */
	public function get_completed_beyond_retention( int $keep_count ): array {
		global $wpdb;

		$rows = $wpdb->get_results( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- {$this->get_table()} is this plugin's own table name, not user input.
			$wpdb->prepare(
				'SELECT * FROM %i WHERE status = %s ORDER BY id DESC LIMIT 1000 OFFSET %d',
				$this->get_table(), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				'completed',
				max( 0, $keep_count )
			),
			ARRAY_A
		);

		return $rows ? $rows : array();
	}
}
