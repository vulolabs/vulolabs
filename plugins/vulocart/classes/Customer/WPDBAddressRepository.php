<?php
/**
 * WPDBAddressRepository class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Customer;

use VuloCart\Database\CustomerRows;
use VuloCart\Database\Table;
use VuloCart\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Customer WPDBAddressRepository.
 *
 * The customers' address books (`vulocart_customer_addresses`), kept as plain array rows because an address has no
 * behaviour of its own. The addresses on an order are copies (`Checkout\AddressService`), not rows of this table.
 *
 * @since 1.0.0
 */
class WPDBAddressRepository {

    use CustomerRows;
    use Table {
        CustomerRows::delete insteadof Table;
    }

    /**
     * The table's name, without the site's prefix.
     *
     * @var string
     */
    const TABLE = Utill::TABLES['customer_addresses'];

    /**
     * Clears the default-billing or default-shipping flag on all of a customer's addresses before a new default is set,
     * so there is only ever one.
     *
     * @param int    $customer_id Owning customer's id.
     * @param string $column      'is_default_billing' or 'is_default_shipping'.
     * @return void
     */
    public function clear_default( int $customer_id, string $column ): void {
        global $wpdb;

        $wpdb->update( $this->get_table(), array( $column => 0 ), array( 'customer_id' => $customer_id ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
    }
}
