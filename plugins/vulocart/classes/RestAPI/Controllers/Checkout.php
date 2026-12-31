<?php
/**
 * Checkout class file.
 *
 * @package VuloCart
 */

namespace VuloCart\RestAPI\Controllers;

use VuloCart\Checkout\CheckoutMode;
use VuloCart\RestAPI\Routes;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Checkout REST controller: the checkout's steps and sessions.
 *
 * `GET /checkout/steps` is the step list every checkout UI renders, in any delivery mode, instead of keeping its own:
 * whatever owns a step adds it to `vulocart_checkout_steps`, and this route sorts them.
 *
 * `/checkout/sessions/*` exposes Checkout\CheckoutService. The routes are public and keyed by the cart token (in the
 * URL, or `cart_token` when starting a session), never a nonce, so a guest with no WordPress session can use every
 * delivery mode.
 *
 * @since 1.0.0
 */
class Checkout extends \WP_REST_Controller {

    use Routes;

    /**
     * Registers this controller's REST routes.
     *
     * @return void
     */
    public function register_routes() {
        $this->add_routes(
            array(
                array( \WP_REST_Server::READABLE, '/checkout/steps', 'get_steps', '__return_true' ),
                array( \WP_REST_Server::CREATABLE, '/checkout/sessions', 'create_session', '__return_true' ),
                array( \WP_REST_Server::READABLE, '/checkout/sessions/(?P<token>[a-zA-Z0-9_-]+)', 'get_session', '__return_true' ),
                array( \WP_REST_Server::EDITABLE, '/checkout/sessions/(?P<token>[a-zA-Z0-9_-]+)', 'update_session', '__return_true' ),
            )
        );
    }

    /**
     * Converts a session array into the REST response shape.
     *
     * @param array $session Session to convert to a REST response shape.
     * @return array<string, mixed>
     */
    private function prepare_session_for_response( array $session ): array {
        return array(
            'cart_token'     => $session['cart_token'],
            'status'         => $session['status'],
            'mode'           => $session['mode'],
            'current_step'   => $session['current_step'],
            'customer_email' => $session['customer_email'],
            'meta'           => $session['meta'],
            'created_at'     => $session['created_at'],
            'updated_at'     => $session['updated_at'],
        );
    }

    /**
     * Every registered checkout step, sorted by `order`. No two steps share an `order`, so usort() not being stable
     * before PHP 8 does not matter.
     *
     * @return \WP_REST_Response
     */
    public function get_steps() {
        /**
         * `vulocart_checkout_steps` - the checkout's steps, each `{id, label, order, rest_base}`. Core adds Customer
         * (10), Address (20), Payment (40), Review (50) and Confirmation (100); the Shipping module adds Shipping (30)
         * while it is on.
         *
         * @param array<int, array{id: string, label: string, order: int, rest_base: string}> $steps Registered step descriptors.
         */
        $steps = apply_filters( 'vulocart_checkout_steps', array() );

        usort(
            $steps,
            function ( $a, $b ) {
                return $a['order'] <=> $b['order'];
            }
        );

        return rest_ensure_response( array_values( $steps ) );
    }

    /**
     * Starts (or returns the existing) session for a cart token.
     *
     * @param \WP_REST_Request $request Full request object.
     * @return \WP_REST_Response|\WP_Error
     */
    public function create_session( $request ) {
        $cart_token = sanitize_text_field( (string) $request->get_param( 'cart_token' ) );

        if ( '' === $cart_token ) {
            return new \WP_Error( 'vulocart_missing_cart_token', esc_html__( 'A cart_token is required.', 'vulocart' ), array( 'status' => 400 ) );
        }

        $mode = sanitize_key( (string) $request->get_param( 'mode' ) );
        $mode = $mode ? $mode : CheckoutMode::MULTI_STEP;

        $session = VuloCart()->checkout_service->start_session( $cart_token, $mode );

        $response = rest_ensure_response( $this->prepare_session_for_response( $session ) );
        $response->set_status( 201 );

        return $response;
    }

    /**
     * Fetches a session by cart token.
     *
     * @param \WP_REST_Request $request Full request object.
     * @return \WP_REST_Response|\WP_Error
     */
    public function get_session( $request ) {
        $session = VuloCart()->checkout_service->get_session( (string) $request->get_param( 'token' ) );

        if ( ! $session ) {
            return new \WP_Error( 'vulocart_checkout_session_not_found', esc_html__( 'No checkout session exists for this cart token.', 'vulocart' ), array( 'status' => 404 ) );
        }

        return rest_ensure_response( $this->prepare_session_for_response( $session ) );
    }

    /**
     * Records step progress on a session.
     *
     * @param \WP_REST_Request $request Full request object.
     * @return \WP_REST_Response|\WP_Error
     */
    public function update_session( $request ) {
        $data = array();

        if ( null !== $request->get_param( 'current_step' ) ) {
            $data['current_step'] = sanitize_key( (string) $request->get_param( 'current_step' ) );
        }

        if ( null !== $request->get_param( 'customer_email' ) ) {
            $data['customer_email'] = sanitize_email( (string) $request->get_param( 'customer_email' ) );
        }

        if ( is_array( $request->get_param( 'meta' ) ) ) {
            $data['meta'] = map_deep( $request->get_param( 'meta' ), 'sanitize_text_field' );
        }

        $session = VuloCart()->checkout_service->update_progress( (string) $request->get_param( 'token' ), $data );

        if ( ! $session ) {
            return new \WP_Error( 'vulocart_checkout_session_not_found', esc_html__( 'No checkout session exists for this cart token.', 'vulocart' ), array( 'status' => 404 ) );
        }

        return rest_ensure_response( $this->prepare_session_for_response( $session ) );
    }
}
