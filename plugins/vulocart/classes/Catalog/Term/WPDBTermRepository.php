<?php
/**
 * WPDBTermRepository class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Catalog\Term;

use VuloCart\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart WPDBTermRepository.
 *
 * The SQL for the terms table (`vulocart_terms`). There is no product-term join table: a product's meta stores its term
 * slugs (`categories`, `tags`, `brand`, `collections`; see RestAPI\Controllers\Products::sanitize_product_meta()), so
 * count_products_for_term() counts with a `LIKE` on that meta and an assignment is stored in one place only. A term is
 * a plain array (TermService's own docblock explains why) - this is the only class that builds it from a `$wpdb` row.
 *
 * @since 1.0.0
 */
class WPDBTermRepository {

    /**
     * Resolves the fully-prefixed `vulocart_terms` table name.
     *
     * @return string
     */
    private function get_table() {
        global $wpdb;
        return $wpdb->prefix . Utill::TABLES['terms'];
    }

    /**
     * Resolves the fully-prefixed `vulocart_products` table name - used by
     * count_products_for_term() only.
     *
     * @return string
     */
    private function get_products_table() {
        global $wpdb;
        return $wpdb->prefix . Utill::TABLES['products'];
    }

    /**
     * Converts a raw `$wpdb` row into a term array.
     *
     * @param array<string, mixed> $row A raw `vulocart_terms` row.
     * @return array
     */
    private function hydrate( $row ): array {
        return array(
            'id'          => (int) $row['id'],
            'taxonomy'    => $row['taxonomy'],
            'name'        => $row['name'],
            'slug'        => $row['slug'],
            'parent_id'   => null === $row['parent_id'] ? null : (int) $row['parent_id'],
            'description' => $row['description'],
            'meta'        => $row['meta'] ? (array) json_decode( $row['meta'], true ) : array(),
            'created_at'  => $row['created_at'],
            'updated_at'  => $row['updated_at'],
        );
    }

    /**
     * Finds one term by id.
     *
     * @param int $id Term id.
     * @return array|null Null if no term with this id exists.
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
     * Finds one term by taxonomy + slug - used to enforce slug uniqueness
     * within a taxonomy (two different taxonomies may reuse the same slug).
     *
     * @param string $taxonomy One of Taxonomy's constants.
     * @param string $slug     URL-safe slug.
     * @return array|null
     */
    public function find_by_slug( string $taxonomy, string $slug ): ?array {
        global $wpdb;

        $row = $wpdb->get_row(
            $wpdb->prepare(
                "SELECT * FROM {$this->get_table()} WHERE taxonomy = %s AND slug = %s", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
                $taxonomy,
                $slug
            ),
            ARRAY_A
        );

        return $row ? $this->hydrate( $row ) : null;
    }

    /**
     * Returns every term in a taxonomy, optionally filtered.
     *
     * @param string                                  $taxonomy One of Taxonomy's constants.
     * @param array{search?: string, parent_id?: int} $args     Filter args.
     * @return array[]
     */
    public function list( string $taxonomy, array $args = array() ): array {
        global $wpdb;

        $where_clauses = array( 'taxonomy = %s' );
        $where_values  = array( $taxonomy );

        if ( ! empty( $args['search'] ) ) {
            $where_clauses[] = 'name LIKE %s';
            $where_values[]  = '%' . $wpdb->esc_like( (string) $args['search'] ) . '%';
        }

        if ( array_key_exists( 'parent_id', $args ) ) {
            if ( null === $args['parent_id'] ) {
                $where_clauses[] = 'parent_id IS NULL';
            } else {
                $where_clauses[] = 'parent_id = %d';
                $where_values[]  = (int) $args['parent_id'];
            }
        }

        $where_sql = 'WHERE ' . implode( ' AND ', $where_clauses );

        $sql = $wpdb->prepare( "SELECT * FROM {$this->get_table()} {$where_sql} ORDER BY name ASC", ...$where_values ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare -- $where_sql is built dynamically above; the sniff can't see its placeholders statically.

        $rows = $wpdb->get_results( $sql, ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared

        return array_map( array( $this, 'hydrate' ), $rows ? $rows : array() );
    }

    /**
     * Persists a new term.
     *
     * @param array $term A term with `id` === null.
     * @return array The same term, with `id` (and timestamps) populated.
     */
    public function insert( array $term ): array {
        global $wpdb;

        $wpdb->insert(
            $this->get_table(),
            array(
                'taxonomy'    => $term['taxonomy'],
                'name'        => $term['name'],
                'slug'        => $term['slug'],
                'parent_id'   => $term['parent_id'],
                'description' => $term['description'],
                'meta'        => wp_json_encode( $term['meta'] ),
            )
        );

        return $this->find( (int) $wpdb->insert_id );
    }

    /**
     * Persists changes to an existing term.
     *
     * @param array $term A term with a non-null `id`.
     * @return array The same term, with `updated_at` refreshed.
     */
    public function update( array $term ): array {
        global $wpdb;

        $wpdb->update(
            $this->get_table(),
            array(
                'name'        => $term['name'],
                'slug'        => $term['slug'],
                'parent_id'   => $term['parent_id'],
                'description' => $term['description'],
                'meta'        => wp_json_encode( $term['meta'] ),
            ),
            array( 'id' => $term['id'] )
        );

        return $this->find( $term['id'] );
    }

    /**
     * Deletes a term.
     *
     * @param int $id Term id.
     * @return bool True if a row was deleted.
     */
    public function delete( int $id ): bool {
        global $wpdb;

        return (bool) $wpdb->delete( $this->get_table(), array( 'id' => $id ) );
    }

    /**
     * Counts the products whose meta references this term's slug. The slug is matched as a quoted JSON string
     * (`"slug"`), so a "shoe" term never counts a "shoes" value.
     *
     * @param array $term The term to count products for.
     * @return int
     */
    public function count_products_for_term( array $term ): int {
        global $wpdb;

        return (int) $wpdb->get_var( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
            $wpdb->prepare(
                "SELECT COUNT(*) FROM {$this->get_products_table()} WHERE meta LIKE %s", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
                '%"' . $wpdb->esc_like( $term['slug'] ) . '"%'
            )
        );
    }
}
