<?php
namespace VuloPilot\Performance\Rest;

use VuloPilot\Performance\CoreWebVitalsRepository;

defined( 'ABSPATH' ) || exit;

/**
 * `POST /performance-vitals-beacon` - this codebase's first public, anonymous REST route.
 *
 * @since 1.0.0
 */
class CoreWebVitalsBeaconRest extends \WP_REST_Controller {

	/**
	 * REST base for this controller's routes.
	 *
	 * @var string
	 */
	protected $rest_base = 'performance-vitals-beacon';

	private const RATE_LIMIT_KEY = 'vulopilot_cwv_beacon_rl';

	private const RATE_LIMIT_WINDOW_SECONDS = 5 * MINUTE_IN_SECONDS;

	private const RATE_LIMIT_MAX = 1000;

	/** A metric outside this range is treated as unmeasured rather than trusted. */
	private const MAX_MS = 60000;

	/** CLS ×1000 - a real CLS is essentially never above 10.0. */
	private const MAX_CLS_THOUSANDTHS = 10000;

	/** Transfer sizes above this are treated as unmeasured. */
	private const MAX_TRANSFER_BYTES = 500 * MB_IN_BYTES;

	/**
	 * Registers POST /performance-vitals-beacon.
	 *
	 * @inheritDoc
	 */
	public function register_routes() {
		register_rest_route(
			VuloPilot()->rest_namespace,
			'/' . $this->rest_base,
			array(
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create_item' ),
					'permission_callback' => '__return_true',
				),
			)
		);
	}

	/**
	 * @param \WP_REST_Request $request Full request object.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function create_item( $request ) {
		if ( ! $this->consume_rate_limit_slot() ) {
			return new \WP_Error( 'vulopilot_rate_limited', __( 'Too many requests.', 'vulopilot' ), array( 'status' => 429 ) );
		}

		$lcp_ms          = $this->sanitize_ms( $request->get_param( 'lcp_ms' ) );
		$inp_ms          = $this->sanitize_ms( $request->get_param( 'inp_ms' ) );
		$cls_thousandths = $this->sanitize_cls( $request->get_param( 'cls_thousandths' ) );
		$page_load_ms    = $this->sanitize_ms( $request->get_param( 'page_load_ms' ) );
		$transfer_bytes  = $this->sanitize_bytes( $request->get_param( 'transfer_bytes' ) );

		if ( null === $lcp_ms && null === $inp_ms && null === $cls_thousandths && null === $page_load_ms && null === $transfer_bytes ) {
			return new \WP_Error( 'vulopilot_no_metrics', __( 'No usable metrics in this request.', 'vulopilot' ), array( 'status' => 400 ) );
		}

		( new CoreWebVitalsRepository() )->record( $lcp_ms, $cls_thousandths, $inp_ms, $page_load_ms, $transfer_bytes );

		return rest_ensure_response( array( 'recorded' => true ) );
	}

	/**
	 * @param mixed $value Raw request value.
	 * @return int|null
	 */
	private function sanitize_ms( $value ): ?int {
		if ( ! is_numeric( $value ) ) {
			return null;
		}

		$ms = (int) round( (float) $value );

		return ( $ms >= 0 && $ms <= self::MAX_MS ) ? $ms : null;
	}

	/**
	 * @param mixed $value Raw request value (already ×1000 from the client).
	 * @return int|null
	 */
	private function sanitize_cls( $value ): ?int {
		if ( ! is_numeric( $value ) ) {
			return null;
		}

		$thousandths = (int) round( (float) $value );

		return ( $thousandths >= 0 && $thousandths <= self::MAX_CLS_THOUSANDTHS ) ? $thousandths : null;
	}

	/**
	 * @param mixed $value Raw request value - summed `transferSize`, in bytes.
	 * @return int|null
	 */
	private function sanitize_bytes( $value ): ?int {
		if ( ! is_numeric( $value ) ) {
			return null;
		}

		$bytes = (int) round( (float) $value );

		return ( $bytes >= 0 && $bytes <= self::MAX_TRANSFER_BYTES ) ? $bytes : null;
	}

	/**
	 * A single sitewide rolling-window counter.
	 *
	 * @return bool True if this request may proceed, false if rate-limited.
	 */
	private function consume_rate_limit_slot(): bool {
		$now   = time();
		$state = get_transient( self::RATE_LIMIT_KEY );

		if ( ! is_array( $state ) || ! isset( $state['resets_at'] ) || $now >= $state['resets_at'] ) {
			$state = array(
				'count'     => 0,
				'resets_at' => $now + self::RATE_LIMIT_WINDOW_SECONDS,
			);
		}

		if ( $state['count'] >= self::RATE_LIMIT_MAX ) {
			return false;
		}

		++$state['count'];
		set_transient( self::RATE_LIMIT_KEY, $state, self::RATE_LIMIT_WINDOW_SECONDS );

		return true;
	}
}
