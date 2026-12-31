<?php
/**
 * CheckoutService class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Checkout;

use VuloCart\EventDispatcher;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart CheckoutService.
 *
 * Checkout sessions (`VuloCart()->checkout_service`): one is started when a cart reaches the checkout, follows its
 * steps, and is completed when the order is placed. Sessions are keyed by cart token, never by a WordPress page, so
 * every delivery mode (the checkout block, and vulocart-pro's popup, drawer, embedded and hosted checkout) tracks them
 * the same way. The checkout REST routes (`RestAPI\Controllers\Checkout`) call it; Pro's abandoned-checkout list reads
 * find_abandoned(). A session (`array{id, cart_token, status, mode, current_step, customer_email, meta, created_at,
 * updated_at}`) is one per cart that reached the checkout; browsing and adding to the cart create none. That makes
 * "started checking out but did not finish" a stored fact (find_abandoned()) instead of a guess from whether an order
 * exists. It's a plain array, built and read by this class and WPDBCheckoutSessionRepository only - neither has
 * behavior of its own, so it doesn't need a class.
 *
 * @since 1.0.0
 */
class CheckoutService {

    /** No order yet. An ACTIVE session old enough is an abandoned checkout (find_abandoned()). */
    const STATUS_ACTIVE = 'active';

    /** An order was placed from the session's cart (handle_order_created()). */
    const STATUS_COMPLETED = 'completed';

    /**
     * The bound repository implementation.
     *
     * @var WPDBCheckoutSessionRepository Resolved via ServiceContainer, not `new`d directly.
     */
    private $repository;

    /**
     * Broadcasts what happened after each mutation.
     *
     * @var EventDispatcher Broadcasts what happened; never decides what should happen.
     */
    private $events;

    /**
     * CheckoutService constructor.
     *
     * @param WPDBCheckoutSessionRepository $repository Resolved via ServiceContainer, not `new`d directly.
     * @param EventDispatcher               $events     Broadcasts what happened; never decides what should happen.
     */
    public function __construct( WPDBCheckoutSessionRepository $repository, EventDispatcher $events ) {
        $this->repository = $repository;
        $this->events     = $events;

        // An order placed from this cart completes its session.
        add_action( 'vulocart_order_created', array( $this, 'handle_order_created' ) );
    }

    /**
     * Finds a session by its cart token.
     *
     * @param string $cart_token Cart\Cart::$token.
     * @return array|null
     */
    public function get_session( string $cart_token ): ?array {
        return $this->repository->find_by_cart_token( $cart_token );
    }

    /**
     * Finds the cart's session, or starts an ACTIVE one: called when the shopper reaches the checkout, not on every
     * cart change, so a session means the checkout was really started.
     *
     * @param string $cart_token Cart\Cart::$token.
     * @param string $mode       One of CheckoutMode's constants.
     * @return array
     */
    public function start_session( string $cart_token, string $mode ): array {
        $existing = $this->repository->find_by_cart_token( $cart_token );

        if ( $existing ) {
            return $existing;
        }

        $mode = in_array( $mode, CheckoutMode::all(), true ) ? $mode : CheckoutMode::MULTI_STEP;

        return $this->repository->insert(
            array(
                'id'             => null,
                'cart_token'     => $cart_token,
                'status'         => self::STATUS_ACTIVE,
                'mode'           => $mode,
                'current_step'   => null,
                'customer_email' => null,
                'meta'           => array(),
                'created_at'     => null,
                'updated_at'     => null,
            )
        );
    }

    /**
     * Records the step the shopper reached and their email once known, so an abandoned checkout shows how far it got
     * and who to contact.
     *
     * @param string                                                                             $cart_token Cart\Cart::$token.
     * @param array{current_step?: string, customer_email?: string, meta?: array<string, mixed>} $data Partial update.
     * @return array|null Null if no session with this cart_token exists yet.
     */
    public function update_progress( string $cart_token, array $data ): ?array {
        $session = $this->repository->find_by_cart_token( $cart_token );

        if ( ! $session ) {
            return null;
        }

        $session['current_step']   = isset( $data['current_step'] ) ? $data['current_step'] : $session['current_step'];
        $session['customer_email'] = isset( $data['customer_email'] ) ? $data['customer_email'] : $session['customer_email'];
        $session['meta']           = isset( $data['meta'] ) ? array_merge( $session['meta'], $data['meta'] ) : $session['meta'];

        return $this->repository->update( $session );
    }

    /**
     * Completes the session of the new order's cart (`vulocart_order_created`). An order placed without the checkout
     * (the admin, the REST API) has no session, and nothing happens.
     *
     * @param array{order: \VuloCart\Order\Order} $payload EventDispatcher's own payload shape.
     * @return void
     */
    public function handle_order_created( array $payload ): void {
        $order = isset( $payload['order'] ) ? $payload['order'] : null;

        if ( ! $order || empty( $order->cart_token ) ) {
            return;
        }

        $session = $this->repository->find_by_cart_token( $order->cart_token );

        if ( ! $session ) {
            return;
        }

        $session['status'] = self::STATUS_COMPLETED;
        $session            = $this->repository->update( $session );

        $this->events->dispatch( 'checkout_session_completed', array( 'session' => $session ) );
    }

    /**
     * Active sessions not updated for at least $minutes minutes: the abandoned checkouts that vulocart-pro's Marketing
     * module lists.
     *
     * @param int $minutes  How stale (in minutes) a still-ACTIVE session must be to count.
     * @param int $page     1-indexed page number.
     * @param int $per_page Rows per page.
     * @return array{data: array[], total: int}
     */
    public function find_abandoned( int $minutes, int $page = 1, int $per_page = 20 ): array {
        $cutoff = gmdate( 'Y-m-d H:i:s', time() - ( max( 1, $minutes ) * MINUTE_IN_SECONDS ) );

        return $this->repository->paginate_stale_active( $cutoff, $page, $per_page );
    }
}
