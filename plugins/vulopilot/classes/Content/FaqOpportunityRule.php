<?php
/**
 * FaqOpportunityRule file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Content;

use VuloPilot\Utill\AbstractBasicRule;
use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Impact;
use VuloPilot\Utill\Recommendation;
use VuloPilot\Utill\RuleType;

defined( 'ABSPATH' ) || exit;

/**
 * Turns Geo\Scanners\GeoFaqOpportunityScanner's "no FAQ-style questions" Finding into a recommendation to draft one with AI.
 *
 * @since 1.0.0
 */
class FaqOpportunityRule extends AbstractBasicRule {

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'faq-opportunity';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Add an FAQ section', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_type(): string {
		return RuleType::SUGGESTION;
	}

	/**
	 * @inheritDoc
	 */
	public function get_priority(): int {
		return 30;
	}

	/**
	 * @inheritDoc
	 */
	public function get_categories(): array {
		return array( 'geo' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_tags(): array {
		return array( 'geo', 'ai-search' );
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
	public function requires_ai(): bool {
		return true;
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
		return 3;
	}

	/**
	 * @inheritDoc
	 */
	public function applies_to( Finding $finding ): bool {
		// Matched on the `faq_opportunity` meta key GeoFaqOpportunityScanner attaches specifically for this.
		return 'geo' === $finding->get_category() && array_key_exists( 'faq_opportunity', $finding->get_meta() );
	}

	/**
	 * @inheritDoc
	 */
	public function get_recommendation( Finding $finding ): Recommendation {
		return new Recommendation(
			$this->get_id(),
			__( 'Ask AI to draft an FAQ section', 'vulopilot' ),
			sprintf(
				/* translators: %s is the finding's own title. */
				__( 'Question-phrased headings are more likely to be lifted directly into an AI answer engine\'s response: %s', 'vulopilot' ),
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
