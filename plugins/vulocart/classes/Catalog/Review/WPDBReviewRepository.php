<?php
/**
 * WPDBReviewRepository class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Catalog\Review;

use VuloCart\Utill;
use VuloCart\Database\Rows;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart WPDBReviewRepository.
 *
 * The SQL for the reviews table (`vulocart_reviews`). VuloCart::init_classes() registers it in the service container.
 * A review is a plain array (ReviewService's own docblock explains why) - this is the only class that builds it from
 * a `$wpdb` row.
 *
 * @since 1.0.0
 */
class WPDBReviewRepository {

    /**
     * Resolves the fully-prefixed `vulocart_reviews` table name.
     *
     * @return string
     */
    private function get_table() {
        global $wpdb;
        return $wpdb->prefix . Utill::TABLES['reviews'];
    }

    /**
     * Converts a raw `$wpdb` row into a review array.
     *
     * @param array<string, mixed> $row A raw `vulocart_reviews` row.
     * @return array
     */
    private function hydrate( $row ): array {
        return array(
            'id'             => (int) $row['id'],
            'product_id'     => (int) $row['product_id'],
            'customer_name'  => $row['customer_name'],
            'customer_email' => $row['customer_email'],
            'rating'         => (int) $row['rating'],
            'title'          => $row['title'],
            'content'        => $row['content'],
            'status'         => $row['status'],
            'created_at'     => $row['created_at'],
            'updated_at'     => $row['updated_at'],
            'user_id'        => isset( $row['user_id'] ) ? (int) $row['user_id'] : null,
            'media'          => ! empty( $row['media'] ) ? (array) json_decode( $row['media'], true ) : array(),
        );
    }

    /**
     * Finds one review by id.
     *
     * @param int $id Review id.
     * @return array|null Null if no review with this id exists.
     */
    public function find( int $id ): ?array {
        global $wpdb;

        $row = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM {$this->get_table()} WHERE id = %d", $id ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
            ARRAY_A
        );

        return $row ? $this->hydrate( $row ) : null;
    }

    /**
     * Returns a page of reviews, optionally filtered.
     *
     * @param array{page?: int, per_page?: int, product_id?: int, status?: string} $args Pagination/filter args.
     * @return array{data: array[], total: int}
     */
    public function paginate( array $args = array() ): array {
        $where_clauses = array();
        $where_values  = array();

        if ( ! empty( $args['product_id'] ) ) {
            $where_clauses[] = 'product_id = %d';
            $where_values[]  = (int) $args['product_id'];
        }

        if ( ! empty( $args['status'] ) ) {
            $where_clauses[] = 'status = %s';
            $where_values[]  = (string) $args['status'];
        }

        list( $rows, $total ) = Rows::page( $this->get_table(), $args, $where_clauses, $where_values );

        return array(
            'data'  => array_map( array( $this, 'hydrate' ), $rows ),
            'total' => $total,
        );
    }

    /**
     * Persists a new review.
     *
     * @param array $review A review with `id` === null.
     * @return array The same review, with `id` (and timestamps) populated.
     */
    public function insert( array $review ): array {
        global $wpdb;

        $wpdb->insert(
            $this->get_table(),
            array(
                'product_id'     => $review['product_id'],
                'customer_name'  => $review['customer_name'],
                'customer_email' => $review['customer_email'],
                'rating'         => $review['rating'],
                'title'          => $review['title'],
                'content'        => $review['content'],
                'status'         => $review['status'],
                'user_id'        => $review['user_id'],
                'media'          => $review['media'] ? wp_json_encode( $review['media'] ) : null,
            )
        );

        return $this->find( (int) $wpdb->insert_id );
    }

    /**
     * Persists changes to an existing review.
     *
     * @param array $review A review with a non-null `id`.
     * @return array The same review, with `updated_at` refreshed.
     */
    public function update( array $review ): array {
        global $wpdb;

        $wpdb->update(
            $this->get_table(),
            array(
                'status' => $review['status'],
            ),
            array( 'id' => $review['id'] )
        );

        return $this->find( $review['id'] );
    }

    /**
     * Deletes a review.
     *
     * @param int $id Review id.
     * @return bool True if a row was deleted.
     */
    public function delete( int $id ): bool {
        global $wpdb;

        return (bool) $wpdb->delete( $this->get_table(), array( 'id' => $id ) );
    }

    /**
     * Counts reviews in each status bucket - backs the admin
     * grid's "saved view" tabs, same pattern Order's own
     * `count_by_fulfillment_status()` establishes.
     *
     * @return array<string, int> Status value => count.
     */
    public function count_by_status(): array {
        return Rows::count_by( $this->get_table(), 'status' );
    }

    /**
     * Rating figures of one product, counting approved reviews only.
     *
     * @param int $product_id Product id.
     * @return array{average: float, count: int, counts: array<int, int>} Average, approved count and the count per star.
     */
    public function rating_summary( int $product_id ): array {
        global $wpdb;

        $rows = $wpdb->get_results(
            $wpdb->prepare( "SELECT rating, COUNT(*) AS total FROM {$this->get_table()} WHERE product_id = %d AND status = %s GROUP BY rating", $product_id, 'approved' ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
            ARRAY_A
        ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

        $counts = array( 5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0 );
        $sum    = 0;
        $count  = 0;

        foreach ( $rows ? $rows : array() as $row ) {
            $stars = (int) $row['rating'];

            if ( isset( $counts[ $stars ] ) ) {
                $counts[ $stars ] = (int) $row['total'];
                $sum             += $stars * (int) $row['total'];
                $count           += (int) $row['total'];
            }
        }

        return array(
            'average' => $count ? round( $sum / $count, 1 ) : 0.0,
            'count'   => $count,
            'counts'  => $counts,
        );
    }
}
