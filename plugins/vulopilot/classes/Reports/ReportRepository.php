<?php
/**
 * ReportRepository class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Reports;

use VuloPilot\Utill\RepositoryUtil;


defined( 'ABSPATH' ) || exit;

/**
 * Persistence for vulopilot_reports.
 *
 * @since 1.0.0
 */
class ReportRepository extends RepositoryUtil {

	/**
	 * @var string[]
	 */
	protected array $filterable_columns = array( 'status', 'report_type' );

	/**
	 * @inheritDoc
	 */
	protected function get_table_key(): string {
		return 'report';
	}

	/**
	 * Generating/ready/failed counts, zero-filled.
	 *
	 * @return array
	 */
	public function get_status_counts(): array {
		return array_merge(
			array(
				'generating' => 0,
				'ready'      => 0,
				'failed'     => 0,
			),
			$this->count_by_column( 'status' )
		);
	}
}
