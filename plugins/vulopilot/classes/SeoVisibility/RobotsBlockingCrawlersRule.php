<?php
/**
 * RobotsBlockingCrawlersRule file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\SeoVisibility;

use VuloPilot\Utill\AbstractBasicRule;
use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Impact;
use VuloPilot\Utill\Recommendation;
use VuloPilot\Utill\RuleType;

defined( 'ABSPATH' ) || exit;

/**
 * Turns RobotsTxtScanner's "robots.txt blocks every crawler" HIGH-severity Finding into a critical recommendation.
 *
 * @since 1.0.0
 */
class RobotsBlockingCrawlersRule extends AbstractBasicRule {

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'robots-blocking-crawlers';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'robots.txt is blocking search engines', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_type(): string {
		return RuleType::CRITICAL;
	}

	/**
	 * @inheritDoc
	 */
	public function get_priority(): int {
		return 95;
	}

	/**
	 * @inheritDoc
	 */
	public function get_categories(): array {
		return array( 'seo' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_tags(): array {
		return array( 'seo', 'indexing' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_estimated_impact(): string {
		return Impact::HIGH;
	}

	/**
	 * @inheritDoc
	 */
	public function get_estimated_time_minutes(): int {
		return 10;
	}

	/**
	 * @inheritDoc
	 */
	public function applies_to( Finding $finding ): bool {
		// Matched on the `blocks_all_crawlers` meta key RobotsTxtScanner attaches only to this specific finding.
		return 'seo' === $finding->get_category() && array_key_exists( 'blocks_all_crawlers', $finding->get_meta() );
	}

	/**
	 * @inheritDoc
	 */
	public function get_recommendation( Finding $finding ): Recommendation {
		return new Recommendation(
			$this->get_id(),
			__( 'Review and fix robots.txt', 'vulopilot' ),
			__( 'robots.txt is currently telling every search engine not to crawl any page on this site. If unintentional, this can remove the site from search results entirely.', 'vulopilot' ),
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
