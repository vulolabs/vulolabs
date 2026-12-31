<?php
/**
 * OrderReviewService class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Checkout;

use VuloCart\Order\CheckoutTotal;
use VuloCart\RestAPI\CartToken;
use VuloCart\RestAPI\Routes;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Review OrderReviewService.
 *
 * Review, part of the store core (not a module): the "Review your order" step of the checkout
 * (`VuloCart()->order_review_service`). Not the same as product reviews (see ProductReviews). Works out the final
 * totals (items, shipping and tax) without saving anything, so the shopper sees the real total before pressing
 * "Place order" - what the order will cost, worked out as `Order\OrderService::create_from_cart()` charges it (the
 * cart's subtotal, shipping, then `Order\CheckoutTotal` for tax, charges and discounts). Its own `POST /review/summary`
 * route backs the checkout's Review step, and `Payment\Rest` charges its total.
 *
 * @since 1.0.0
 */
class OrderReviewService extends \WP_REST_Controller {

    use Routes;

    /**
     * REST base for this controller's routes.
     *
     * @var string
     */
    protected $rest_base = 'review';

    /**
     * Creates the order review service, its route and the checkout's Review step.
     */
    public function __construct() {
        VuloCart()->order_review_service = $this;

        add_action( 'rest_api_init', array( $this, 'register_routes' ) );
        add_filter( 'vulocart_checkout_steps', array( $this, 'register_checkout_step' ) );
    }

    /**
     * Registers its own checkout step - see Customer/CustomerService.php's own
     * docblock on register_checkout_step() for what this mechanism is.
     *
     * @param array<int, array<string, mixed>> $steps Already-registered step descriptors.
     * @return array<int, array<string, mixed>>
     */
    public function register_checkout_step( $steps ) {
        $steps[] = array(
            'id'        => 'review',
            'label'     => __( 'Review', 'vulocart' ),
            'order'     => 50,
            'rest_base' => 'review',
        );

        return $steps;
    }

    /**
     * Registers its REST routes.
     *
     * @return void
     */
    public function register_routes(): void {
        $this->add_routes(
            array(
                array( \WP_REST_Server::CREATABLE, '/review/summary', 'get_summary', '__return_true' ),
            )
        );
    }

    /**
     * Builds and returns a full order preview for the current cart plus
     * in-progress checkout selections.
     *
     * @param \WP_REST_Request $request Full request object.
     * @return \WP_REST_Response|\WP_Error
     */
    public function get_summary( $request ) {
        $token = CartToken::of( $request );

        if ( '' === $token ) {
            return new \WP_Error( 'vulocart_missing_cart_token', esc_html__( 'A cart_token (or X-Cart-Token header) is required.', 'vulocart' ), array( 'status' => 400 ) );
        }

        $billing_address  = $request->get_param( 'billing_address' );
        $shipping_address = $request->get_param( 'shipping_address' );
        $shipping_method  = $request->get_param( 'shipping_method' ) ? sanitize_key( (string) $request->get_param( 'shipping_method' ) ) : null;
        $payment_method   = $request->get_param( 'payment_method' ) ? sanitize_key( (string) $request->get_param( 'payment_method' ) ) : null;

        try {
            $address_service = VuloCart()->address_service;

            if ( is_array( $billing_address ) ) {
                $billing_address = $address_service->sanitize( $billing_address );
            }

            if ( is_array( $shipping_address ) ) {
                $shipping_address = $address_service->sanitize( $shipping_address );
            }
        } catch ( \Exception $e ) {
            $billing_address  = is_array( $billing_address ) ? $billing_address : null;
            $shipping_address = is_array( $shipping_address ) ? $shipping_address : null;
        }

        try {
            $summary = $this->build_summary(
                $token,
                is_array( $billing_address ) ? $billing_address : null,
                is_array( $shipping_address ) ? $shipping_address : null,
                $shipping_method,
                $payment_method
            );
        } catch ( \InvalidArgumentException $exception ) {
            return new \WP_Error( 'vulocart_review_unavailable', esc_html( $exception->getMessage() ), array( 'status' => 400 ) );
        }

        return rest_ensure_response( $summary );
    }

    /**
     * A preview of the order for a cart and the checkout choices made so far: everything the Review step shows.
     *
     * @param string                    $cart_token       Opaque client-held cart identity.
     * @param array<string, mixed>|null $billing_address  Sanitized billing address, if given.
     * @param array<string, mixed>|null $shipping_address Sanitized shipping address, if given.
     * @param string|null               $shipping_method  Chosen shipping method id.
     * @param string|null               $payment_method   Chosen payment method id.
     * @param string|null               $customer_email   The buyer's email, when known (a tax exemption can depend on it).
     * @return array<string, mixed>
     * @throws \InvalidArgumentException If the cart does not exist or is empty.
     */
    public function build_summary(
        string $cart_token,
        $billing_address = null,
        $shipping_address = null,
        $shipping_method = null,
        $payment_method = null,
        $customer_email = null
    ): array {
        $cart_service = VuloCart()->cart_service;
        $cart         = $cart_service->find_cart( $cart_token );

        if ( ! $cart || empty( $cart->items ) ) {
            throw new \InvalidArgumentException( 'Cart is empty or does not exist.' );
        }

        $totals = $cart_service->get_totals( $cart );

        // Same rule as OrderService::create_from_cart(): a cart with nothing to ship is priced without shipping.
        if ( ! $cart_service->needs_shipping( $cart ) ) {
            $shipping_method  = null;
            $shipping_address = null;
        }

        $shipping_service = VuloCart()->shipping_service ?? null;
        $shipping_cost    = ( $shipping_service && $shipping_method ) ? $shipping_service->calculate_cost( $shipping_method, $shipping_service->context_for_cart( $cart, $shipping_address ? $shipping_address : $billing_address, (float) $totals['subtotal'] ) ) : 0.0;

        $sum = CheckoutTotal::of( $cart, (float) $totals['subtotal'], (float) $shipping_cost, $shipping_address, $billing_address, $cart_token, $customer_email, $shipping_method );
        $tax = $sum['tax'];

        $payment_service = VuloCart()->payment_service ?? null;
        $payment_status  = $payment_service ? $payment_service->get_initial_payment_status() : 'pending';

        $product_service = VuloCart()->product_service;

        $items = array();

        foreach ( $cart->items as $item ) {
            $product = $product_service->get_product( $item->product_id );

            $items[] = array(
                'product_id' => $item->product_id,
                'title'      => $product ? $product->title : '',
                'quantity'   => $item->quantity,
                'unit_price' => $item->unit_price,
                'currency'   => $item->currency,
                'subtotal'   => \VuloCart\Currency::round( $item->unit_price * $item->quantity, $item->currency ),
            );
        }

        return array(
            'currency'               => $cart->currency,
            'items'                  => $items,
            'billing_address'        => $billing_address,
            'shipping_address'       => $shipping_address,
            'shipping_method'        => $shipping_method,
            'shipping_cost'          => $shipping_cost,
            'payment_method'         => $payment_method,
            'initial_payment_status' => $payment_status,
            'subtotal'               => $totals['subtotal'],
            'tax_amount'             => (float) $tax['amount'],
            // Each tax on its own line (name, rate, amount), and - when prices include tax - the part of the total that is tax.
            'tax_lines'              => $tax['lines'],
            'tax_included'           => (float) $tax['included'],
            'prices_include_tax'     => (bool) $tax['inclusive'],
            // Added besides products, shipping and tax, e.g. a refundable deposit.
            'charges'                => $sum['charges'],
            'total'                  => $sum['total'],
            // The same amounts with or without tax, when Settings → Tax → Display shows them other than entered.
            'display'                => self::display( $cart, $tax, (float) $shipping_cost ),
        );
    }

    /**
     * The summary's amounts as the cart and checkout show them (Settings → Tax → Display), or null when they are shown
     * as entered. Lines and shipping get their own tax added or taken out; the total stays what is charged, and the
     * tax is then added (`tax_amount`, `tax_lines`) or said to be included (`tax_included`). A discount, being the
     * difference, comes out with or without its tax too.
     *
     * @param \VuloCart\Cart\Cart  $cart          The cart.
     * @param array<string, mixed> $tax           What TaxService::calculate_cart() answered.
     * @param float                $shipping_cost What shipping costs.
     * @return array{inclusive: bool, items: array<int, float>, subtotal: float, shipping_cost: float, tax_amount: float, tax_lines: array, tax_included: float}|null
     *         `items`: each line's amount, by cart item id.
     */
    public static function display( $cart, array $tax, float $shipping_cost ): ?array {
        $service = VuloCart()->tax_service ?? null;

        if ( ! $service || ! $service->is_enabled() ) {
            return null;
        }

        $incl    = 'incl' === $service->display_mode( 'cart' );
        $entered = (bool) $tax['inclusive'];

        if ( $incl === $entered ) {
            return null;
        }

        // A line's own rate, from what was taxed (after discounts the rate is the same); ours when a provider left it out.
        $rate_of = static function ( $part, int $product_id ) use ( $service ): float {
            if ( is_array( $part ) && (float) ( $part['net'] ?? 0 ) > 0 ) {
                return (float) $part['tax'] / (float) $part['net'];
            }

            return $service->product_rate( $product_id ) / 100;
        };
        $shown   = static fn( float $amount, float $rate ) => $incl ? $amount * ( 1 + $rate ) : $amount / ( 1 + $rate );
        $items   = array();
        $parts   = array_values( (array) ( $tax['items'] ?? array() ) );

        foreach ( array_values( (array) $cart->items ) as $at => $item ) {
            $amount             = (float) $item->unit_price * (int) $item->quantity;
            $items[ $item->id ] = \VuloCart\Currency::round( $shown( $amount, $rate_of( $parts[ $at ] ?? null, (int) $item->product_id ) ), $cart->currency );
        }

        $ship  = is_array( $tax['shipping'] ?? null ) ? $tax['shipping'] : null;
        $taxed = round( (float) $tax['amount'] + (float) $tax['included'], 4 );

        return array(
            'inclusive'     => $incl,
            'items'         => $items,
            'subtotal'      => \VuloCart\Currency::round( array_sum( $items ), $cart->currency ),
            'shipping_cost' => $ship ? \VuloCart\Currency::round( $incl ? (float) $ship['net'] + (float) $ship['tax'] : (float) $ship['net'], $cart->currency ) : $shipping_cost,
            'tax_amount'    => $incl ? 0.0 : $taxed,
            'tax_lines'     => $incl ? array() : (array) $tax['lines'],
            'tax_included'  => $incl ? $taxed : 0.0,
        );
    }
}
