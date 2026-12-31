<?php
namespace VuloPilot\Performance;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags a site where WordPress core's own native lazy-loading has been disabled by a theme or plugin.
 *
 * @since 1.0.0
 */
class LazyLoadingScanner extends ScannerUtil {

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'lazy-loading';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Lazy Loading', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'performance';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		if ( wp_lazy_loading_enabled( 'img', 'the_content' ) ) {
			return array();
		}

		return array(
			new Finding(
				__( 'Native lazy-loading is disabled', 'vulopilot' ),
				Severity::LOW,
				$this->get_category(),
				__( 'A theme or plugin has disabled WordPress\'s built-in lazy-loading for images, so all images now load immediately instead of only as visitors scroll to them.', 'vulopilot' ),
				'setting',
				'wp_lazy_loading_enabled',
				array(
					'recommended_fix' => array(
						__( 'Check whether a theme or plugin is filtering wp_lazy_loading_enabled to false, and remove that filter if it isn\'t intentional.', 'vulopilot' ),
						__( 'Enable lazy loading in your caching/optimization plugin if it offers the option.', 'vulopilot' ),
						__( 'Confirm below-the-fold images include loading="lazy" after re-enabling.', 'vulopilot' ),
						__( 'Re-run this scan to confirm lazy loading is active again.', 'vulopilot' ),
					),
				)
			),
		);
	}
}
