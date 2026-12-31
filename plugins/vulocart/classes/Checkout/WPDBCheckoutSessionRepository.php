<?php
/**
 * WPDBCheckoutSessionRepository class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Checkout;

use VuloCart\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart WPDBCheckoutSessionRepository.
 *
 * The SQL for the checkout sessions table (`vulocart_checkout_sessions`). VuloCart::init_classes() registers it in the
 * service container. A session is a plain array (CheckoutService's own docblock explains why) - this is the only
 * class that builds it from a `$wpdb` row.
 *
 * @since 1.0.0
 */
class WPDBCheckoutSessionRepository {

    /**
     * Resolves the fully-prefixed table name.
     *
     * @return string
     */
    private function get_table(): string {
        global $wpdb;
        return $wpdb->prefix . Utill::TABLES['checkout_sessions'];
    }

    /**
     * Converts a raw `$wpdb` row into a session array.
     *
     * @param array<string, mixed> $row A raw `vulocart_checkout_sessions` row.
     * @return array
     */
    private function hydrate( array $row ): array {
        return array(
            'id'             => (int) $row['id'],
            'cart_token'     => $row['cart_token'],
            'status'         => $row['status'],
            'mode'           => $row['mode'],
            'current_step'   => $row['current_step'],
            'customer_email' => $row['customer_email'],
            'meta'           => $row['meta'] ? (array) json_decode( $row['meta'], true ) : array(),
            'created_at'     => $row['created_at'],
            'updated_at'     => $row['updated_at'],
        );
    }

    /**
     * Converts a session array into a `$wpdb`-ready row.
     *
     * @param array $session Session to convert to a `$wpdb`-ready row.
     * @return array<string, mixed>
     */
    private function to_row( array $session ): array {
        return array(
            'cart_token'     => $session['cart_token'],
            'status'         => $session['status'],
            'mode'           => $session['mode'],
            'current_step'   => $session['current_step'],
            'customer_email' => $session['customer_email'],
            'meta'           => wp_json_encode( $session['meta'] ),
        );
    }

    /**
     * Finds a session by its cart token.
     *
     * @param string $cart_token Cart\Cart::$token.
     * @return array|null
     */
    public function find_by_cart_token( string $cart_token ): ?array {
        global $wpdb;

        $row = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM {$this->get_table()} WHERE cart_token = %s", $cart_token ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
            ARRAY_A
        );

        return $row ? $this->hydrate( $row ) : null;
    }

    /**
     * Persists a new session.
     *
     * @param array $session A session with `id` === null.
     * @return array The same session, with `id` (and timestamps) populated.
     */
    public function insert( array $session ): array {
        global $wpdb;

        $wpdb->insert( $this->get_table(), $this->to_row( $session ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

        return $this->find_by_cart_token( $session['cart_token'] );
    }

    /**
     * Persists changes to an existing session.
     *
     * @param array $session A session with a non-null `id`.
     * @return array The same session, with `updated_at` refreshed.
     */
    public function update( array $session ): array {
        global $wpdb;

        $wpdb->update( $this->get_table(), $this->to_row( $session ), array( 'id' => $session['id'] ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

        return $this->find_by_cart_token( $session['cart_token'] );
    }

    /**
     * Lists active sessions last touched before $before - vulocart-pro's
     * Abandoned Checkout feature's own query, exposed here since only
     * this repository talks SQL directly.
     *
     * @param string $before   MySQL datetime string cutoff.
     * @param int    $page     1-indexed page number.
     * @param int    $per_page Rows per page.
     * @return array{data: array[], total: int}
     */
    public function paginate_stale_active( string $before, int $page, int $per_page ): array {
        global $wpdb;

        $table  = $this->get_table();
        $page   = max( 1, $page );
        $offset = ( $page - 1 ) * max( 1, $per_page );

        $total = (int) $wpdb->get_var( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
            $wpdb->prepare(
                "SELECT COUNT(*) FROM {$table} WHERE status = %s AND updated_at < %s", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
                CheckoutService::STATUS_ACTIVE,
                $before
            )
        );

        $rows = $wpdb->get_results( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
            $wpdb->prepare(
                "SELECT * FROM {$table} WHERE status = %s AND updated_at < %s ORDER BY updated_at DESC LIMIT %d OFFSET %d", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
                CheckoutService::STATUS_ACTIVE,
                $before,
                $per_page,
                $offset
            ),
            ARRAY_A
        );

        return array(
            'data'  => array_map( array( $this, 'hydrate' ), $rows ? $rows : array() ),
            'total' => $total,
        );
    }
}
