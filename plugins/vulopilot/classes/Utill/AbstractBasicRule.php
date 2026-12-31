<?php
/**
 * AbstractBasicRule file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * Base class for free-tier rules, with defaults for tags, fixability, AI requirement, impact and estimated time.
 *
 * @since 1.0.0
 */
abstract class AbstractBasicRule implements RuleInterface {

	/**
	 * @inheritDoc
	 */
	public function get_tier(): string {
		return 'free';
	}

	/**
	 * @inheritDoc
	 */
	public function get_tags(): array {
		return array();
	}

	/**
	 * @inheritDoc
	 */
	public function is_fixable(): bool {
		return false;
	}

	/**
	 * @inheritDoc
	 */
	public function requires_ai(): bool {
		return false;
	}

	/**
	 * @inheritDoc
	 */
	public function get_estimated_impact(): string {
		return Impact::MEDIUM;
	}

	/**
	 * @inheritDoc
	 */
	public function get_estimated_time_minutes(): int {
		return 5;
	}

	/**
	 * @inheritDoc
	 */
	abstract public function get_id(): string;

	/**
	 * @inheritDoc
	 */
	abstract public function get_label(): string;

	/**
	 * @inheritDoc
	 */
	abstract public function get_type(): string;

	/**
	 * @inheritDoc
	 */
	abstract public function get_priority(): int;

	/**
	 * @inheritDoc
	 */
	abstract public function get_categories(): array;

	/**
	 * @inheritDoc
	 */
	abstract public function applies_to( \VuloPilot\Utill\Finding $finding ): bool;

	/**
	 * @inheritDoc
	 */
	abstract public function get_recommendation( \VuloPilot\Utill\Finding $finding ): \VuloPilot\Utill\Recommendation;
}
