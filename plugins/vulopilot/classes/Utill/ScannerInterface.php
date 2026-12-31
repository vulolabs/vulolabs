<?php
/**
 * ScannerInterface file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * Interface for a site scanner.
 *
 * @since 1.0.0
 */
interface ScannerInterface {

	/**
	 * @return string Unique, stable scanner id.
	 */
	public function get_id(): string;

	/**
	 * @return string Human-readable label.
	 */
	public function get_label(): string;

	/**
	 * @return string Category this scanner's findings belong to.
	 */
	public function get_category(): string;

	/**
	 * @return string 'free' or 'pro'.
	 */
	public function get_tier(): string;

	/**
	 * Runs the scan.
	 *
	 * @return Finding[]
	 */
	public function scan(): array;
}
