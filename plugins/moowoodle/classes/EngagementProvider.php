<?php
/**
 * EngagementProvider class file.
 *
 * @package MooWoodle
 */

namespace MooWoodle;

defined( 'ABSPATH' ) || exit;

use VuloLabs\Engagement\Engagement;
use VuloLabs\Engagement\VuloCloudTracker;

/**
 * Registers MooWoodle as a consumer of the shared MultivendorX Engagement Framework -- same
 * pattern as CatalogX's/Notifima's own EngagementProvider. All of MooWoodle's admin notices
 * (classes/Discovery/Communications.php) and its opt-in usage telemetry (VuloCloudTracker) are
 * served through this one shared package rather than bespoke code.
 *
 * @since 3.3.0
 */
class EngagementProvider {

	const SOURCE = 'moowoodle';

	/**
	 * Guard option so `setup_completed` is only ever dispatched once.
	 *
	 * @var string
	 */
	const SETUP_DISPATCHED_FLAG = 'moowoodle_engagement_setup_dispatched';

	/**
	 * Registers the provider if the shared framework package is available.
	 */
	public function __construct() {
		if ( ! class_exists( Engagement::class ) ) {
			return;
		}

		add_action( 'moowoodle_loaded', array( $this, 'register' ) );
	}

	/**
	 * Register this plugin with the shared framework, and the notices/telemetry it requests.
	 * register_campaigns() is deferred to `init` separately - `moowoodle_loaded` fires too early
	 * for `__()` calls on translatable content (triggers WP's "translation loading too early"
	 * notice), same reasoning as CatalogX's/Notifima's EngagementProvider.
	 */
	public function register() {
		Engagement::instance()->register_provider( self::SOURCE, MooWoodle()->rest_namespace );

		new Discovery\Communications();

		new VuloCloudTracker(
			array(
				'plugin_id'        => self::SOURCE,
				'plugin_version'   => MooWoodle()->version,
				'vulocloud_url'    => MOOWOODLE_VULOCLOUD_URL,
				'vulocloud_org_id' => MOOWOODLE_VULOCLOUD_ORGANIZATION_ID,
				'rest_namespace'   => MooWoodle()->rest_namespace,
				'plugin_label'     => 'MooWoodle',
				'pro_version'      => defined( 'MOOWOODLE_PRO_PLUGIN_VERSION' ) ? MOOWOODLE_PRO_PLUGIN_VERSION : '',
				'plugin_file'      => MooWoodle()->file,
				'plugin_base'      => MooWoodle()->plugin_base,
			)
		);

		add_action( 'init', array( $this, 'register_campaigns' ) );
		$this->dispatch_setup_completed_on_install();
		add_action( 'moowoodle_after_enrol_moodle_user', array( $this, 'dispatch_feature_used_event' ) );
	}

	/**
	 * Register MooWoodle's onboarding campaign, shown once `setup_completed` fires. Not gated
	 * on usage duration - onboarding is a first-run moment. Priority competes fairly with the
	 * consent prompt and other notices (priority must exceed 90 to win, see Notices::render()).
	 * Hooked to `init`, same early-textdomain reason as register().
	 */
	public function register_campaigns() {
		if ( ! is_admin() ) {
			return;
		}

		Engagement::instance()->notices->request(
			array(
				'kind'      => 'campaign',
				'id'        => 'moowoodle_product_discovery',
				'type'      => 'onboarding',
				'source'    => self::SOURCE,
				'priority'  => 40,
				'trigger'   => array(
					'event' => 'setup_completed',
				),
				'content'   => array(
					'title'       => __( 'Explore more MooWoodle capabilities', 'moowoodle' ),
					'description' => __( 'MooWoodle Pro adds bulk enrollment tools, cohort/group sync and advanced reporting on top of the free Moodle-WooCommerce bridge.', 'moowoodle' ),
					'layout'      => 'card',
				),
				'actions'   => array(
					array(
						'id'    => 'explore',
						'label' => __( 'Explore MooWoodle Pro', 'moowoodle' ),
						'type'  => 'url',
						'url'   => MOOWOODLE_PRO_SHOP_URL,
					),
					array(
						'id'    => 'dismiss',
						'label' => __( 'Dismiss', 'moowoodle' ),
						'type'  => 'dismiss',
					),
				),
				'frequency' => array(
					'max_impressions' => 2,
					'cooldown_days'   => 14,
				),
			)
		);
	}

	/**
	 * Dispatch `setup_completed` once, ever - the SETUP_DISPATCHED_FLAG guard is itself
	 * sufficient, so this runs straight from register() on `moowoodle_loaded`.
	 */
	public function dispatch_setup_completed_on_install() {
		if ( ! is_admin() || get_option( self::SETUP_DISPATCHED_FLAG ) ) {
			return;
		}

		update_option( self::SETUP_DISPATCHED_FLAG, 1, false );

		Engagement::instance()->dispatch( 'setup_completed', array(), self::SOURCE );
	}

	/**
	 * Local usage milestone - dispatched on `moowoodle_after_enrol_moodle_user`, the existing
	 * action Enrollment.php already fires once a student is enrolled. Only actually queued for
	 * transmission if telemetry consent is currently accepted (checked inside
	 * TelemetryManager::queue_event()).
	 */
	public function dispatch_feature_used_event() {
		Engagement::instance()->dispatch(
			'feature_used',
			array( 'feature' => 'enrollment' ),
			self::SOURCE
		);
	}
}
