<?php
namespace VuloPilot\Security;

use VuloPilot\Utill\FindingRepository;
use VuloPilot\Utill\ScoreSnapshotRepository;

defined( 'ABSPATH' ) || exit;

/**
 * Records a daily snapshot of the security score.
 *
 * @since 1.0.0
 */
class SecurityScoreSnapshotRecorder {

	private const CRON_HOOK = 'vulopilot_security_snapshot_daily';

	/** SecurityScoreSnapshotRecorder constructor. */
	public function __construct() {
		add_action( 'vulopilot_scan_completed', array( $this, 'record_today' ), 20 );
		add_action( 'init', array( $this, 'ensure_daily_snapshot_scheduled' ) );
		add_action( self::CRON_HOOK, array( $this, 'record_today' ) );
	}

	/**
	 * @return void
	 */
	public function record_today(): void {
		$findings  = new FindingRepository();
		$breakdown = $findings->get_severity_breakdown_for_category( 'security' );

		// Logarithmic, not linear, per-tier penalty.
		$score = 100
			- ( 15 * log( 1 + $breakdown['critical'] ) )
			- ( 8 * log( 1 + $breakdown['high'] ) )
			- ( 3 * log( 1 + $breakdown['medium'] ) )
			- ( 1 * log( 1 + $breakdown['low'] ) );

		$score = (int) round( max( 0, min( 100, $score ) ) );

		$repository     = new ScoreSnapshotRepository( 'security' );
		$previous_score = $this->find_previous_score( $repository );

		$repository->upsert_today( $score );

		/**
		 * @param int      $score          Today's real security_score (0-100).
		 * @param int|null $previous_score The most recent prior day's security_score.
		 */
		do_action( 'vulopilot_security_score_recorded', $score, $previous_score );
	}

	/**
	 * @param ScoreSnapshotRepository $repository Repository to read history from.
	 * @return int|null The most recent snapshot strictly before today, or null if none exists yet.
	 */
	private function find_previous_score( ScoreSnapshotRepository $repository ): ?int {
		$today = current_time( 'Y-m-d' );

		foreach ( array_reverse( $repository->get_recent( 7 ) ) as $row ) {
			if ( $today !== $row['snapshot_date'] ) {
				return (int) $row['security_score'];
			}
		}

		return null;
	}

	/**
	 * Standard wp_next_scheduled()-guarded wp_schedule_event() pattern.
	 *
	 * @return void
	 */
	public function ensure_daily_snapshot_scheduled(): void {
		if ( ! wp_next_scheduled( self::CRON_HOOK ) ) {
			wp_schedule_event( time(), 'daily', self::CRON_HOOK );
		}
	}
}
