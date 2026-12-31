<?php
namespace VuloPilot\SiteHealth;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags any pending WordPress core, plugin, or theme update, using core's own update-check APIs rather than re-implementing version comparison.
 *
 * @since 1.0.0
 */
class UpdatesScanner extends ScannerUtil {

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'updates';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Updates', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'updates';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		if ( ! function_exists( 'get_core_updates' ) ) {
			require_once ABSPATH . 'wp-admin/includes/update.php';
		}

		$findings = array();

		$core_updates = get_core_updates();
		if ( is_array( $core_updates ) && isset( $core_updates[0]->response ) && 'upgrade' === $core_updates[0]->response ) {
			$findings[] = new Finding(
				sprintf(
					/* translators: %s is the available WordPress core version. */
					__( 'WordPress core update available (%s)', 'vulopilot' ),
					$core_updates[0]->version
				),
				Severity::HIGH,
				$this->get_category(),
				__( 'Running an outdated core version increases security risk and can cause plugin/theme compatibility issues.', 'vulopilot' ),
				'core',
				$core_updates[0]->version
			);
		}

		$plugin_updates = get_plugin_updates();
		foreach ( $plugin_updates as $plugin_file => $plugin_data ) {
			// Finding needs a string description, never null.
			$findings[] = new Finding(
				sprintf(
					/* translators: %s is the plugin name. */
					__( 'Plugin update available: %s', 'vulopilot' ),
					$plugin_data->Name // phpcs:ignore WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase -- get_plugin_updates()'s own property name, not ours to rename.
				),
				Severity::MEDIUM,
				$this->get_category(),
				sprintf(
					/* translators: %s is the plugin name. */
					__( 'A newer version of %s is available. Keeping plugins up to date closes known security holes and fixes bugs.', 'vulopilot' ),
					$plugin_data->Name // phpcs:ignore WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase -- get_plugin_updates()'s own property name, not ours to rename.
				),
				'plugin',
				$plugin_file
			);
		}

		$theme_updates = get_theme_updates();
		foreach ( $theme_updates as $stylesheet => $theme ) {
			$findings[] = new Finding(
				sprintf(
					/* translators: %s is the theme name. */
					__( 'Theme update available: %s', 'vulopilot' ),
					$theme->get( 'Name' )
				),
				Severity::MEDIUM,
				$this->get_category(),
				sprintf(
					/* translators: %s is the theme name. */
					__( 'A newer version of %s is available. Keeping themes up to date closes known security holes and fixes bugs.', 'vulopilot' ),
					$theme->get( 'Name' )
				),
				'theme',
				$stylesheet
			);
		}

		return $findings;
	}
}
