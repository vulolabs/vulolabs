<?php
/**
 * DormantPluginRule file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\SiteHealth;

use VuloPilot\Utill\AbstractBasicRule;
use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Impact;
use VuloPilot\Utill\Recommendation;
use VuloPilot\Utill\RuleType;

defined( 'ABSPATH' ) || exit;

/**
 * Turns PluginsScanner's "inactive plugin installed" Finding into a recommendation to remove or reactivate it.
 *
 * @since 1.0.0
 */
class DormantPluginRule extends AbstractBasicRule {

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'dormant-plugin';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Remove or reactivate inactive plugin', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_type(): string {
		return RuleType::WARNING;
	}

	/**
	 * @inheritDoc
	 */
	public function get_priority(): int {
		return 20;
	}

	/**
	 * @inheritDoc
	 */
	public function get_categories(): array {
		return array( 'plugins' );
	}

	/**
	 * @inheritDoc
	 */
	public function is_fixable(): bool {
		return true;
	}

	/**
	 * @inheritDoc
	 */
	public function get_estimated_impact(): string {
		return Impact::LOW;
	}

	/**
	 * @inheritDoc
	 */
	public function get_estimated_time_minutes(): int {
		return 3;
	}

	/**
	 * @inheritDoc
	 */
	public function applies_to( Finding $finding ): bool {
		return 'plugins' === $finding->get_category() && 'plugin' === $finding->get_object_type();
	}

	/**
	 * @inheritDoc
	 */
	public function get_recommendation( Finding $finding ): Recommendation {
		return new Recommendation(
			$this->get_id(),
			__( 'Clean up an unused plugin', 'vulopilot' ),
			sprintf(
				/* translators: %s is the finding's own title, e.g. "Inactive plugin installed: Hello Dolly". */
				__( 'Inactive plugins still carry known vulnerabilities and disk footprint: %s', 'vulopilot' ),
				$finding->get_title()
			),
			$this->get_type(),
			$this->get_priority(),
			$this->get_categories(),
			$this->get_tags(),
			$this->is_fixable(),
			$this->requires_ai(),
			$this->get_estimated_impact(),
			$this->get_estimated_time_minutes(),
			$finding->get_object_type(),
			$finding->get_object_ref()
		);
	}
}
