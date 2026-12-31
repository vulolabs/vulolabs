<?php
/**
 * GatewayRegistry class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Payment;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Payment GatewayRegistry.
 *
 * Where every `PaymentGatewayInterface` implementation becomes known to `PaymentService`: collected from the
 * `vulocart_payment_gateways` filter (applied once, lazily, on first use), the same shape `vulocart_checkout_steps`
 * uses for checkout steps. PaymentManager registers this plugin's offline gateways and Stripe and PayPal this way;
 * vulocart-pro's gateways (Square, Mollie, Razorpay and the rest) hook the same filter.
 *
 * @since 1.0.0
 */
class GatewayRegistry {

    /**
     * Every registered gateway, keyed by id - null until first resolved.
     *
     * @var array<string, PaymentGatewayInterface>|null
     */
    private $gateways = null;

    /**
     * Collects every registered gateway, calling the filter exactly once
     * per request.
     *
     * @return array<string, PaymentGatewayInterface>
     */
    private function resolve(): array {
        if ( null !== $this->gateways ) {
            return $this->gateways;
        }

        $registered     = (array) apply_filters( 'vulocart_payment_gateways', array() );
        $this->gateways = array();

        foreach ( $registered as $gateway ) {
            if ( $gateway instanceof PaymentGatewayInterface ) {
                $this->gateways[ $gateway->get_id() ] = $gateway;
            }
        }

        return $this->gateways;
    }

    /**
     * Every registered gateway, configured or not: the Payments settings tab needs an unconfigured gateway's credential
     * fields too.
     *
     * @return PaymentGatewayInterface[]
     */
    public function all(): array {
        return array_values( $this->resolve() );
    }

    /**
     * Every registered gateway that's actually usable right now - backs
     * `GET /payment/methods`, the checkout wizard's own Payment step.
     *
     * @return PaymentGatewayInterface[]
     */
    public function get_active(): array {
        return array_values( array_filter( $this->resolve(), fn( $gateway ) => $gateway->is_configured() ) );
    }

    /**
     * Resolves one gateway by id, regardless of configuration state -
     * `PaymentService` itself re-checks `is_configured()` before actually
     * charging anything.
     *
     * @param string $id A gateway's own `get_id()` value.
     * @return PaymentGatewayInterface|null Null if no gateway with this id is registered.
     */
    public function get( string $id ): ?PaymentGatewayInterface {
        $gateways = $this->resolve();

        return isset( $gateways[ $id ] ) ? $gateways[ $id ] : null;
    }
}
