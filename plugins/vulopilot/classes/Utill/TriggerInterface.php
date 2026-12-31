<?php
/**
 * TriggerInterface file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * Interface for an automation trigger.
 *
 * @since 1.0.0
 */
interface TriggerInterface {

	/**
	 * @return string Unique, stable trigger id.
	 */
	public function get_id(): string;

	/**
	 * @return string Human-readable label.
	 */
	public function get_label(): string;

	/**
	 * Hooks whatever WordPress/cron mechanism this trigger needs, calling $on_fire whenever it fires.
	 *
	 * @param callable $on_fire
	 * @return void
	 */
	public function register( callable $on_fire ): void;
}
