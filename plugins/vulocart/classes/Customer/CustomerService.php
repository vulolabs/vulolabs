<?php
/**
 * CustomerService class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Customer;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Customer CustomerService.
 *
 * Customer, part of the store core (not a module): customer records, addresses and notes, what the customer REST
 * routes, the account page and the order hooks call (`VuloCart()->customer_service`). A customer (`array{id, email,
 * wp_user_id, name, phone, total_orders, total_spent, last_order_at, created_at, updated_at}`) is one per email -
 * keyed by `email` (unique in the customers table) rather than by WP user, because guests can check out; `wp_user_id`
 * is filled in once the email is used by a signed-in account. `total_orders`, `total_spent` and `last_order_at` are
 * stored columns, recounted from the orders whenever one of them changes (`WPDBCustomerRepository::refresh_totals()`).
 * It's a plain array, built and read by this class and WPDBCustomerRepository only - neither has behavior of its own,
 * so it doesn't need a class.
 *
 * Every order dispatches `vulocart_order_created`; this class then finds or creates the customer, recounts their order
 * totals and saves a signed-in shopper's checkout addresses to their address book. It also adds the Customer step to
 * the checkout, and recounts the totals when an order's payment or fulfillment status changes or the order is deleted.
 *
 * @since 1.0.0
 */
class CustomerService {

    /**
     * User meta holding a signed-in buyer's checkout phone number, so resolve_current() can prefill it next time.
     *
     * @var string
     */
    const PHONE_USER_META_KEY = 'vulocart_phone';

    /**
     * User meta set once the account's address book was filled from its past orders (import_order_addresses()).
     *
     * @var string
     */
    const ADDRESSES_IMPORTED_USER_META_KEY = 'vulocart_addresses_imported';

    /**
     * Owns the customers table.
     *
     * @var WPDBCustomerRepository
     */
    private $customers;

    /**
     * Owns the customer addresses table.
     *
     * @var WPDBAddressRepository
     */
    private $addresses;

    /**
     * Owns the customer notes table.
     *
     * @var WPDBNoteRepository
     */
    private $notes;

    /**
     * Creates the repositories and routes, adds the Customer checkout step, and keeps customer order totals up to
     * date as orders change.
     */
    public function __construct() {
        $this->customers = new WPDBCustomerRepository();
        $this->addresses = new WPDBAddressRepository();
        $this->notes     = new WPDBNoteRepository();

        VuloCart()->customer_service = $this;

        new Rest();
        // The customer account page's routes (the `vulocart/account` block).
        new AccountRest();
        new Registration();

        add_filter( 'vulocart_checkout_steps', array( $this, 'register_checkout_step' ) );
        add_action( 'vulocart_order_created', array( $this, 'maybe_record_order' ) );
        add_action( 'vulocart_order_payment_status_changed', array( $this, 'maybe_refresh_totals' ) );
        add_action( 'vulocart_order_fulfillment_status_changed', array( $this, 'maybe_refresh_totals' ) );
        add_action( 'vulocart_order_deleted', array( $this, 'maybe_refresh_totals' ) );
    }

    /**
     * Keeps a customer's totals in step with a status change on one of their orders.
     *
     * @param array{order: object} $payload Order\Order under the 'order' key.
     * @return void
     */
    public function maybe_refresh_totals( $payload ) {
        $this->refresh_for_order( $payload['order'] );
    }

    /**
     * `vulocart_order_created`'s own listener.
     *
     * @param array{order: object} $payload Order\Order under the 'order' key.
     * @return void
     */
    public function maybe_record_order( $payload ) {
        $this->record_order( $payload['order'] );

        // Only an order the shopper placed at the checkout: an order made in the admin or a renewal has no cart.
        if ( ! empty( $payload['order']->cart_token ) ) {
            try {
                $this->remember_addresses( $payload['order'] );
            } catch ( \Throwable $e ) {
                // The order is placed (and maybe paid) by now; an address that could not be saved must not fail it.
                unset( $e );
            }
        }
    }

    /**
     * Adds the Customer step to the checkout (`vulocart_checkout_steps`).
     *
     * @param array<int, array<string, mixed>> $steps Already-registered step descriptors.
     * @return array<int, array<string, mixed>>
     */
    public function register_checkout_step( $steps ) {
        $steps[] = array(
            'id'        => 'customer',
            'label'     => __( 'Customer', 'vulocart' ),
            'order'     => 10,
            'rest_base' => 'customer',
        );

        return $steps;
    }

    /**
     * The checkout's Customer step starting values: a signed-in buyer gets their account's name and email and their
     * saved phone number; a guest gets empty values. This only prefills the form; whether guests may check out is the
     * `guest_checkout_enabled` setting, enforced by `Order\Rest`.
     *
     * @return array{is_logged_in: bool, user_id: int|null, email: string, name: string, phone: string}
     */
    public function resolve_current(): array {
        if ( ! is_user_logged_in() ) {
            return array(
                'is_logged_in' => false,
                'user_id'      => null,
                'email'        => '',
                'name'         => '',
                'phone'        => '',
            );
        }

        $user = wp_get_current_user();

        return array(
            'is_logged_in' => true,
            'user_id'      => (int) $user->ID,
            'email'        => (string) $user->user_email,
            'name'         => (string) $user->display_name,
            'phone'        => (string) get_user_meta( $user->ID, self::PHONE_USER_META_KEY, true ),
        );
    }

    /**
     * Remembers a logged-in buyer's phone number for next time.
     *
     * @param int    $user_id WP user id.
     * @param string $phone   Phone number to remember.
     * @return void
     */
    public function remember_phone( int $user_id, string $phone ): void {
        if ( '' === $phone ) {
            return;
        }

        update_user_meta( $user_id, self::PHONE_USER_META_KEY, sanitize_text_field( $phone ) );
    }

    /**
     * Fetches one customer by id.
     *
     * @param int $id Customer id.
     * @return array|null
     */
    public function get( int $id ): ?array {
        return $this->customers->find( $id );
    }

    /**
     * Fetches one customer by email.
     *
     * @param string $email A candidate email.
     * @return array|null
     */
    public function get_by_email( string $email ): ?array {
        return $this->customers->find_by_email( $email );
    }

    /**
     * A page of customers, optionally searched - backs the admin
     * Customers list screen.
     *
     * @param array{page?: int, per_page?: int, search?: string} $args Pagination/filter args.
     * @return array{data: array[], total: int}
     */
    public function list_customers( array $args = array() ): array {
        return $this->customers->paginate( $args );
    }

    /**
     * Finds the customer for an email, or creates one. Orders, the signed-in account's routes, the admin's Add New and
     * the migrators all come through here, so an email never gets two customer rows.
     *
     * Fires `vulocart_customer_created` the first time an email is seen, guests included; Pro's WorkflowBuilder
     * ("Customer Registered" trigger) and Webhooks (`customer.created`) listen to it.
     *
     * @param string      $email      An email - the durable identity key.
     * @param string|null $name       Display name, if known.
     * @param string|null $phone      Phone number, if known.
     * @param int|null    $wp_user_id WP user id, if the request is logged in.
     * @return array
     */
    public function find_or_create_by_email( string $email, $name = null, $phone = null, $wp_user_id = null ): array {
        $existing = $this->customers->find_by_email( $email );

        if ( $existing ) {
            // The most recent name, phone and account win: they can change between orders.
            $existing['name']       = $name ? $name : $existing['name'];
            $existing['phone']      = $phone ? $phone : $existing['phone'];
            $existing['wp_user_id'] = $wp_user_id ? $wp_user_id : $existing['wp_user_id'];

            return $this->customers->update( $existing );
        }

        $customer = $this->customers->insert(
            array(
                'id'            => null,
                'email'         => $email,
                'wp_user_id'    => $wp_user_id,
                'name'          => $name,
                'phone'         => $phone,
                'total_orders'  => 0,
                'total_spent'   => 0.0,
                'last_order_at' => null,
                'created_at'    => null,
                'updated_at'    => null,
            )
        );

        do_action( 'vulocart_customer_created', array( 'customer' => $customer ) );

        return $customer;
    }

    /**
     * Finds or creates the order's customer and recounts their totals (`CustomerService::maybe_record_order()`, on
     * `vulocart_order_created`). An order without an email has no customer to key on, so it is skipped.
     *
     * @param object $order `Order\Order`.
     * @return void
     */
    public function record_order( $order ): void {
        if ( empty( $order->customer_email ) ) {
            return;
        }

        $customer = $this->find_or_create_by_email(
            $order->customer_email,
            $order->customer_name,
            $order->customer_phone,
            $order->customer_user_id
        );

        $this->customers->refresh_totals( (string) $customer['email'] );
    }

    /**
     * Brings a customer's totals back in line with their orders - called whenever an order's payment or fulfillment
     * status changes, since a payment, a refund or a cancellation all move the numbers.
     *
     * @param object $order `Order\Order`.
     * @return void
     */
    public function refresh_for_order( $order ): void {
        if ( ! empty( $order->customer_email ) ) {
            $this->customers->refresh_totals( (string) $order->customer_email );
        }
    }

    /**
     * Updates a customer's own editable profile fields.
     *
     * @param int                  $id   Customer id.
     * @param array<string, mixed> $data Already-sanitized partial update (`name`/`phone`/`wp_user_id`).
     * @return array|null Null if no customer with this id exists.
     */
    public function update_profile( int $id, array $data ): ?array {
        $customer = $this->customers->find( $id );

        if ( ! $customer ) {
            return null;
        }

        $customer['name']       = array_key_exists( 'name', $data ) ? $data['name'] : $customer['name'];
        $customer['phone']      = array_key_exists( 'phone', $data ) ? $data['phone'] : $customer['phone'];
        $customer['wp_user_id'] = array_key_exists( 'wp_user_id', $data ) ? $data['wp_user_id'] : $customer['wp_user_id'];

        return $this->customers->update( $customer );
    }

    /**
     * Every address belonging to a customer.
     *
     * @param int $customer_id Owning customer's id.
     * @return array<int, array<string, mixed>>
     */
    public function list_addresses( int $customer_id ): array {
        return $this->addresses->list_for_customer( $customer_id );
    }

    /**
     * Adds an address to a customer's own address book.
     *
     * @param int                  $customer_id Owning customer's id.
     * @param array<string, mixed> $data        Already-sanitized address fields.
     * @return array<string, mixed>
     */
    public function add_address( int $customer_id, array $data ): array {
        if ( ! empty( $data['is_default_billing'] ) ) {
            $this->addresses->clear_default( $customer_id, 'is_default_billing' );
        }

        if ( ! empty( $data['is_default_shipping'] ) ) {
            $this->addresses->clear_default( $customer_id, 'is_default_shipping' );
        }

        $data['customer_id'] = $customer_id;

        return $this->addresses->insert( $data );
    }

    /**
     * Updates an address in a customer's own address book.
     *
     * @param int                  $id          Address id.
     * @param int                  $customer_id Owning customer's id.
     * @param array<string, mixed> $data        Already-sanitized partial update.
     * @return array<string, mixed>|null Null if no address with this id exists for this customer.
     */
    public function update_address( int $id, int $customer_id, array $data ): ?array {
        $address = $this->addresses->find( $id );

        if ( ! $address || (int) $address['customer_id'] !== $customer_id ) {
            return null;
        }

        if ( ! empty( $data['is_default_billing'] ) ) {
            $this->addresses->clear_default( $customer_id, 'is_default_billing' );
        }

        if ( ! empty( $data['is_default_shipping'] ) ) {
            $this->addresses->clear_default( $customer_id, 'is_default_shipping' );
        }

        return $this->addresses->update( $id, $data );
    }

    /**
     * Deletes an address from a customer's own address book.
     *
     * @param int $id          Address id.
     * @param int $customer_id Owning customer's id.
     * @return bool
     */
    public function delete_address( int $id, int $customer_id ): bool {
        return $this->addresses->delete( $id, $customer_id );
    }

    /**
     * Fills an empty address book, once per account, from the account's latest order with a full address: orders placed
     * before checkout addresses were saved left it empty. A shopper who empties it later is not refilled.
     *
     * @param \WP_User $user        The signed-in shopper.
     * @param int      $customer_id Their customer id.
     * @return void
     */
    public function import_order_addresses( $user, int $customer_id ): void {
        if ( get_user_meta( $user->ID, self::ADDRESSES_IMPORTED_USER_META_KEY, true ) ) {
            return;
        }

        update_user_meta( $user->ID, self::ADDRESSES_IMPORTED_USER_META_KEY, 1 );

        if ( $this->list_addresses( $customer_id ) || ! isset( VuloCart()->order_service ) ) {
            return;
        }

        $orders = VuloCart()->order_service->list_orders(
            array(
                'customer_user_id' => (int) $user->ID,
                'customer_email'   => (string) $user->user_email,
                'per_page'         => 10,
            )
        );

        foreach ( $orders['data'] as $order ) {
            // A guest order placed with the account's email is the shopper's too.
            $order                   = clone $order;
            $order->customer_user_id = (int) $user->ID;
            $this->remember_addresses( $order );

            if ( $this->list_addresses( $customer_id ) ) {
                return;
            }
        }
    }

    /**
     * Saves the addresses a signed-in shopper ordered with to the address book of their account, each place once. An
     * address becomes the default billing or shipping one only while the customer has none.
     *
     * @param object $order `Order\Order`, placed at the checkout.
     * @return void
     */
    public function remember_addresses( $order ): void {
        $user = $order->customer_user_id ? get_userdata( (int) $order->customer_user_id ) : false;

        if ( ! $user || '' === (string) $user->user_email ) {
            return;
        }

        // The account page's customer goes by the account's email, which need not be the one given at the checkout.
        $email    = (string) $user->user_email;
        $customer = $this->customers->find_by_email( $email ) ?? $this->find_or_create_by_email( $email, (string) $user->display_name, null, (int) $user->ID );
        $saved    = $this->addresses->list_for_customer( (int) $customer['id'] );
        $places   = array(
            'is_default_shipping' => $order->shipping_address ? $order->shipping_address : ( $order->shipping_method ? $order->billing_address : null ),
            'is_default_billing'  => $order->billing_address,
        );

        foreach ( $places as $default => $address ) {
            $entry = is_array( $address ) ? self::book_entry( $address, (string) $order->customer_phone ) : null;

            if ( null === $entry ) {
                continue;
            }

            $is_first = ! in_array( 1, array_map( 'intval', array_column( $saved, $default ) ), true );
            $match    = null;

            foreach ( $saved as $index => $row ) {
                if ( self::same_place( $row, $entry ) ) {
                    $match = $index;
                    break;
                }
            }

            if ( null === $match ) {
                $saved[] = $this->add_address( (int) $customer['id'], $entry + array( $default => $is_first ? 1 : 0 ) );
            } elseif ( $is_first ) {
                $saved[ $match ] = $this->addresses->update( (int) $saved[ $match ]['id'], array( $default => 1 ) ) ?? $saved[ $match ];
            }
        }
    }

    /**
     * An order's address as an address book entry, or null when it is incomplete (the billing address of an order with
     * nothing to ship holds only the country, region and postcode).
     *
     * @param array<string, mixed> $address Order address.
     * @param string               $phone   The order's phone, for an address that has none.
     * @return array<string, string>|null
     */
    private static function book_entry( array $address, string $phone ): ?array {
        $entry = array();

        foreach ( array( 'full_name', 'phone', 'address_1', 'address_2', 'city', 'state', 'postcode', 'country' ) as $field ) {
            $entry[ $field ] = trim( (string) ( $address[ $field ] ?? '' ) );
        }

        foreach ( \VuloCart\Checkout\AddressService::required_fields( $entry['country'] ) as $field ) {
            if ( '' === $entry[ $field ] ) {
                return null;
            }
        }

        $entry['phone'] = '' !== $entry['phone'] ? $entry['phone'] : $phone;

        // The column holds 30 characters; a longer value would cost the whole address.
        if ( mb_strlen( $entry['phone'] ) > 30 ) {
            $entry['phone'] = '';
        }

        return $entry;
    }

    /**
     * Whether two addresses are the same place for the same person, whatever the case or the phone.
     *
     * @param array<string, mixed> $one   An address.
     * @param array<string, mixed> $other Another address.
     * @return bool
     */
    private static function same_place( array $one, array $other ): bool {
        foreach ( array( 'full_name', 'address_1', 'address_2', 'city', 'state', 'postcode', 'country' ) as $field ) {
            if ( 0 !== strcasecmp( trim( (string) ( $one[ $field ] ?? '' ) ), trim( (string) ( $other[ $field ] ?? '' ) ) ) ) {
                return false;
            }
        }

        return true;
    }

    /**
     * Every note belonging to a customer.
     *
     * @param int $customer_id Owning customer's id.
     * @return array<int, array<string, mixed>>
     */
    public function list_notes( int $customer_id ): array {
        return $this->notes->list_for_customer( $customer_id );
    }

    /**
     * Adds an internal note about a customer.
     *
     * @param int    $customer_id    Owning customer's id.
     * @param int    $author_user_id The WP user id who wrote it.
     * @param string $note           Note text.
     * @return array<string, mixed>
     */
    public function add_note( int $customer_id, int $author_user_id, string $note ): array {
        return $this->notes->add( $customer_id, $author_user_id, $note );
    }

    /**
     * Deletes a note.
     *
     * @param int $id          Note id.
     * @param int $customer_id Owning customer's id.
     * @return bool
     */
    public function delete_note( int $id, int $customer_id ): bool {
        return $this->notes->delete( $id, $customer_id );
    }

    /**
     * A customer's orders, newest first, one page at a time.
     *
     * @param string $email    Customer's own email.
     * @param int    $page     Page number.
     * @param int    $per_page Page size.
     * @return array{data: array<int, mixed>, total: int}
     */
    public function get_order_history( string $email, int $page = 1, int $per_page = 20 ): array {
        if ( '' === $email ) {
            return array(
                'data'  => array(),
                'total' => 0,
            );
        }

        try {
            // An exact match: the admin search matches parts of emails, names and order numbers, so it would mix in
            // other customers' orders (and their addresses, which the customer page shows).
            return VuloCart()->order_service->list_orders( // phpcs:ignore WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase -- magic __get(), not a real property.
                array(
                    'page'           => $page,
                    'per_page'       => $per_page,
                    'customer_email' => $email,
                )
            );
        } catch ( \Exception $e ) {
            unset( $e );
            return array( 'data' => array(), 'total' => 0 );
        }
    }

    /**
     * The customers matching every entry of `$criteria` (see `WPDBCustomerRepository::find_matching()`). Pro's customer
     * segments (CustomerGrowth `SegmentUtil`) call this rather than the table.
     *
     * @param array<int, array{field: string, operator: string, value: mixed}> $criteria AND-combined criteria.
     * @param bool                                                             $only_count Whether to return just the count.
     * @return array{data: array[], total: int}
     */
    public function find_matching( array $criteria, bool $only_count = false ): array {
        return $this->customers->find_matching( $criteria, $only_count );
    }

    /**
     * A customer's lifetime numbers. The totals are stored columns (`WPDBCustomerRepository::refresh_totals()`); only
     * the average order value is worked out here.
     *
     * @param array $customer A customer.
     * @return array{total_orders: int, total_spent: float, average_order_value: float, last_order_at: string|null}
     */
    public function get_analytics( array $customer ): array {
        return array(
            'total_orders'        => $customer['total_orders'],
            'total_spent'         => $customer['total_spent'],
            'average_order_value' => $customer['total_orders'] > 0 ? round( $customer['total_spent'] / $customer['total_orders'], 2 ) : 0.0,
            'last_order_at'       => $customer['last_order_at'],
        );
    }

    /**
     * Permanently deletes a customer with their saved addresses and notes. Their orders are kept - they are the
     * store's sales records and carry the customer's name and email themselves. `vulocart_customer_deleted` lets a
     * module that keeps its own rows per customer (groups, wishlists, ...) remove them.
     *
     * @param int $id Customer id.
     * @return bool True if the customer existed and was deleted.
     */
    public function delete_customer( int $id ): bool {
        $customer = $this->customers->find( $id );

        if ( ! $customer ) {
            return false;
        }

        $this->addresses->delete_for_customer( $id );
        $this->notes->delete_for_customer( $id );

        if ( ! $this->customers->delete( $id ) ) {
            return false;
        }

        do_action( 'vulocart_customer_deleted', array( 'customer' => $customer ) );

        return true;
    }

    /**
     * Deletes several customers through the same single-customer path.
     *
     * @param int[] $ids Customer ids.
     * @return int Number of customers actually deleted.
     */
    public function bulk_delete( array $ids ): int {
        $deleted = 0;

        foreach ( $ids as $id ) {
            if ( $this->delete_customer( (int) $id ) ) {
                ++$deleted;
            }
        }

        return $deleted;
    }
}
