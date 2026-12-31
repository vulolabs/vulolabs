<?php
/**
 * Logger class file.
 *
 * @package VuloBackup
 */

namespace VuloBackup\Logging;

use VuloBackup\Settings\Settings;
use VuloBackup\Storage\Vault;
use VuloBackup\Utill;
use VuloLabs\Logging\Logger as SharedLogger;

defined( 'ABSPATH' ) || exit;

/**
 * The activity log (what VuloBackup did and when) and each job's own detailed log.
 *
 * Both are plain files inside the private storage folder, one JSON object per line, so they survive
 * a database restore. The write/read/trim/redact mechanics are the shared VuloLabs\Logging\Logger's;
 * this class keeps VuloBackup's own public API (and the backup/restore-specific bits: job logs, the
 * activity log's own path, retention pruning, failure notification emails) unchanged.
 *
 * @since 1.0.0
 */
class Logger {

	const LEVEL_INFO    = 'info';
	const LEVEL_WARNING = 'warning';
	const LEVEL_ERROR   = 'error';

	/**
	 * The activity log is trimmed once it grows past this size.
	 */
	const MAX_BYTES = 2097152;

	/**
	 * Storage folder.
	 *
	 * @var Vault
	 */
	private $vault;

	/**
	 * Settings.
	 *
	 * @var Settings
	 */
	private $settings;

	/**
	 * Shared file-logging mechanics (JSON-per-line shape, at our own chosen path).
	 *
	 * @var SharedLogger
	 */
	private $shared;

	/**
	 * Constructor.
	 *
	 * @param Vault    $vault    Storage folder.
	 * @param Settings $settings Settings.
	 */
	public function __construct( Vault $vault, Settings $settings ) {
		$this->vault    = $vault;
		$this->settings = $settings;
		$this->shared   = new SharedLogger( 'vulobackup-activity', self::MAX_BYTES );
	}

	/**
	 * Registers values that must never appear in a log, such as a storage secret in use.
	 *
	 * @param string[] $secrets Secret values.
	 * @return void
	 */
	public function hide( array $secrets ) {
		$this->shared->hide( $secrets );
	}

	/**
	 * Records an event in the activity log.
	 *
	 * @param string $level   info, warning or error.
	 * @param string $event   Machine name, e.g. backup_completed.
	 * @param string $message What happened, for the administrator.
	 * @param array  $context Optional `backup` or `restore` id.
	 * @return void
	 */
	public function log( $level, $event, $message, array $context = array() ) {
		if ( ! $this->vault->ensure() ) {
			return;
		}

		$this->shared->append(
			$this->file(),
			array(
				'event'   => sanitize_key( $event ),
				'message' => $message,
				'job'     => isset( $context['job'] ) ? sanitize_key( (string) $context['job'] ) : '',
			),
			$level
		);
	}

	/**
	 * Appends a line to one job's own log.
	 *
	 * @param string $job_dir The job's folder.
	 * @param string $message What happened.
	 * @param string $level   info, warning or error.
	 * @return void
	 */
	public function job( $job_dir, $message, $level = self::LEVEL_INFO ) {
		if ( ! is_dir( $job_dir ) ) {
			return;
		}

		$this->shared->append( $job_dir . '/log.jsonl', array( 'message' => $message ), $level );
	}

	/**
	 * Reads log lines, newest first.
	 *
	 * @param string $file  Log file.
	 * @param int    $limit Most lines to return.
	 * @param string $level Only this level, or '' for all.
	 * @return array[]
	 */
	public static function read( $file, $limit = 200, $level = '' ) {
		$rows = ( new SharedLogger( 'vulobackup-activity', self::MAX_BYTES ) )->read( $file, $limit, $level );

		foreach ( $rows as &$row ) {
			if ( isset( $row['time'] ) ) {
				$row['time_display'] = Utill::format_datetime( (string) $row['time'] );
			}
		}

		return $rows;
	}

	/**
	 * Returns the path of the activity log.
	 *
	 * @return string Path of the activity log.
	 */
	public function file() {
		return $this->vault->base() . '/logs/activity.jsonl';
	}

	/**
	 * Drops activity older than the configured number of days.
	 *
	 * @return void
	 */
	public function prune() {
		$cutoff = gmdate( 'Y-m-d H:i:s', time() - DAY_IN_SECONDS * (int) $this->settings->get( 'log_retention_days' ) );

		$this->shared->prune( $this->file(), $cutoff );
	}

	/**
	 * Deletes the whole activity log.
	 *
	 * @return void
	 */
	public function clear() {
		$this->shared->clear_path( $this->file() );
	}

	/**
	 * Emails the administrator that a backup or restore failed. Sent once per job, and the result is
	 * recorded as "handed to WordPress", which is all WordPress can tell us.
	 *
	 * @param array  $job     The failed job.
	 * @param string $subject What failed, e.g. "Scheduled backup failed".
	 * @return bool Whether WordPress accepted the message for sending.
	 */
	public function notify_failure( array $job, $subject ) {
		if ( ! $this->settings->get( 'notify_failure' ) ) {
			return false;
		}

		$to = (string) $this->settings->get( 'notify_email' );
		$to = '' !== $to ? $to : (string) get_option( 'admin_email' );

		if ( ! is_email( $to ) ) {
			return false;
		}

		$site = wp_specialchars_decode( (string) get_bloginfo( 'name' ), ENT_QUOTES );
		$body = implode(
			"\n\n",
			array(
				/* translators: %s: site address. */
				sprintf( __( 'VuloBackup on %s reports a problem.', 'vulobackup' ), home_url( '/' ) ),
				$this->shared->scrub( (string) ( $job['error'] ?? '' ) ),
				/* translators: %s: admin URL. */
				sprintf( __( 'Details: %s', 'vulobackup' ), admin_url( 'admin.php?page=vulobackup#&tab=backups' ) ),
			)
		);

		$accepted = (bool) wp_mail( $to, sprintf( '[%s] %s', $site, $subject ), $body );

		$this->log(
			$accepted ? self::LEVEL_INFO : self::LEVEL_WARNING,
			'notification',
			$accepted
				? __( 'A failure notification was handed to WordPress for sending.', 'vulobackup' )
				: __( 'WordPress could not send the failure notification email.', 'vulobackup' ),
			array( 'job' => (string) ( $job['id'] ?? '' ) )
		);

		return $accepted;
	}
}
