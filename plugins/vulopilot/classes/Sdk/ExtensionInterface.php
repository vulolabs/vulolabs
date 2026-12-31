<?php
/**
 * ExtensionInterface file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Sdk;

defined( 'ABSPATH' ) || exit;

/**
 * Interface for a third-party extension registered through the SDK.
 *
 * @since 1.0.0
 */
interface ExtensionInterface {

	/**
	 * @return string Unique, stable extension id.
	 */
	public function get_id(): string;

	/**
	 * @return string Human-readable name.
	 */
	public function get_name(): string;

	/**
	 * @return string This extension's own version, e.g. '1.2.0'.
	 */
	public function get_version(): string;

	/**
	 * @return string Lowest core VuloPilot version this extension is known to work against.
	 */
	public function get_minimum_vulopilot_version(): string;

	/**
	 * Called once, only after ExtensionManager has confirmed get_minimum_vulopilot_version() is satisfied by the running core version.
	 *
	 * @return void
	 */
	public function register(): void;
}
