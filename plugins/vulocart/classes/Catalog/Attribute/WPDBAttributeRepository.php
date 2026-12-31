<?php
/**
 * WPDBAttributeRepository class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Catalog\Attribute;

use VuloCart\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart WPDBAttributeRepository.
 *
 * The SQL for the attributes and attribute values tables (`vulocart_attributes`, `vulocart_attribute_values`).
 * VuloCart::init_classes() registers it in the service container. An attribute and a value are plain arrays
 * (AttributeService's own docblock explains why) - this is the only class that builds them from a `$wpdb` row.
 *
 * @since 1.0.0
 */
class WPDBAttributeRepository {

    /**
     * Resolves the fully-prefixed `vulocart_attributes` table name.
     *
     * @return string
     */
    private function get_attributes_table() {
        global $wpdb;
        return $wpdb->prefix . Utill::TABLES['attributes'];
    }

    /**
     * Resolves the fully-prefixed `vulocart_attribute_values` table name.
     *
     * @return string
     */
    private function get_values_table() {
        global $wpdb;
        return $wpdb->prefix . Utill::TABLES['attribute_values'];
    }

    /**
     * Converts a raw `$wpdb` row into a value array.
     *
     * @param array<string, mixed> $row A raw `vulocart_attribute_values` row.
     * @return array{id: int, attribute_id: int, value: string, created_at: ?string}
     */
    private function hydrate_value( $row ) {
        return array(
            'id'           => (int) $row['id'],
            'attribute_id' => (int) $row['attribute_id'],
            'value'        => $row['value'],
            'created_at'   => $row['created_at'],
        );
    }

    /**
     * Loads every value belonging to an attribute, in insertion order.
     *
     * @param int $attribute_id Owning attribute id.
     * @return array[]
     */
    private function load_values( $attribute_id ) {
        global $wpdb;

        $rows = $wpdb->get_results(
            $wpdb->prepare(
                "SELECT * FROM {$this->get_values_table()} WHERE attribute_id = %d ORDER BY id ASC", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
                $attribute_id
            ),
            ARRAY_A
        );

        return array_map( array( $this, 'hydrate_value' ), $rows ? $rows : array() );
    }

    /**
     * Converts a raw `$wpdb` row into a domain attribute array.
     *
     * @param array<string, mixed> $row A raw `vulocart_attributes` row.
     * @return array{id: int, name: string, slug: string, values: array, created_at: ?string, updated_at: ?string}
     */
    private function hydrate( $row ) {
        return array(
            'id'         => (int) $row['id'],
            'name'       => $row['name'],
            'slug'       => $row['slug'],
            'values'     => $this->load_values( (int) $row['id'] ),
            'created_at' => $row['created_at'],
            'updated_at' => $row['updated_at'],
        );
    }

    /**
     * Finds one attribute by id, with its values loaded.
     *
     * @param int $id Attribute id.
     * @return array|null Null if no attribute with this id exists.
     */
    public function find( int $id ): ?array {
        global $wpdb;

        $row = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM {$this->get_attributes_table()} WHERE id = %d", $id ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
            ARRAY_A
        );

        return $row ? $this->hydrate( $row ) : null;
    }

    /**
     * Finds one attribute by slug.
     *
     * @param string $slug URL/key-safe slug.
     * @return array|null
     */
    public function find_by_slug( string $slug ): ?array {
        global $wpdb;

        $row = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM {$this->get_attributes_table()} WHERE slug = %s", $slug ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
            ARRAY_A
        );

        return $row ? $this->hydrate( $row ) : null;
    }

    /**
     * Returns every attribute, with values loaded.
     *
     * @return array[]
     */
    public function list(): array {
        global $wpdb;

        $rows = $wpdb->get_results( "SELECT * FROM {$this->get_attributes_table()} ORDER BY name ASC", ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- static SQL, no user input.

        return array_map( array( $this, 'hydrate' ), $rows ? $rows : array() );
    }

    /**
     * Persists a new attribute.
     *
     * @param array{name: string, slug: string} $attribute An attribute with no $id yet.
     * @return array The same attribute, with $id (and timestamps) populated.
     */
    public function insert( array $attribute ): array {
        global $wpdb;

        $wpdb->insert(
            $this->get_attributes_table(),
            array(
                'name' => $attribute['name'],
                'slug' => $attribute['slug'],
            )
        );

        return $this->find( (int) $wpdb->insert_id );
    }

    /**
     * Persists changes to an existing attribute.
     *
     * @param array{id: int, name: string, slug: string} $attribute An attribute with a non-null $id.
     * @return array The same attribute, with $updated_at refreshed.
     */
    public function update( array $attribute ): array {
        global $wpdb;

        $wpdb->update(
            $this->get_attributes_table(),
            array(
                'name' => $attribute['name'],
                'slug' => $attribute['slug'],
            ),
            array( 'id' => $attribute['id'] )
        );

        return $this->find( $attribute['id'] );
    }

    /**
     * Deletes an attribute and every one of its values.
     *
     * @param int $id Attribute id.
     * @return bool True if a row was deleted.
     */
    public function delete( int $id ): bool {
        global $wpdb;

        $wpdb->delete( $this->get_values_table(), array( 'attribute_id' => $id ) );

        return (bool) $wpdb->delete( $this->get_attributes_table(), array( 'id' => $id ) );
    }

    /**
     * Persists a new value under an attribute.
     *
     * @param array{attribute_id: int, value: string} $value A value with no $id yet.
     * @return array The same value, with $id (and timestamps) populated.
     */
    public function insert_value( array $value ): array {
        global $wpdb;

        $wpdb->insert(
            $this->get_values_table(),
            array(
                'attribute_id' => $value['attribute_id'],
                'value'        => $value['value'],
            )
        );

        $row = $wpdb->get_row(
            $wpdb->prepare( "SELECT * FROM {$this->get_values_table()} WHERE id = %d", $wpdb->insert_id ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
            ARRAY_A
        );

        return $this->hydrate_value( $row );
    }

    /**
     * Deletes one attribute value.
     *
     * @param int $value_id Value id.
     * @return bool True if a row was deleted.
     */
    public function delete_value( int $value_id ): bool {
        global $wpdb;

        return (bool) $wpdb->delete( $this->get_values_table(), array( 'id' => $value_id ) );
    }
}
