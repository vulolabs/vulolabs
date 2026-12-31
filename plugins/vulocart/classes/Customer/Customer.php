<?php
/**
 * Customer class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Customer;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Customer Customer entity.
 *
 * One customer per email. Keyed by `email` (unique in the customers table) rather than by WP user, because guests can
 * check out; `wp_user_id` is filled in once the email is used by a signed-in account. `total_orders`, `total_spent` and
 * `last_order_at` are stored columns, recounted from the orders whenever one of them changes
 * (`WPDBCustomerRepository::refresh_totals()`).
 *
 * @since 1.0.0
 */
class Customer {

    /**
     * Customer id.
     *
     * @var int|null Null for a customer not yet persisted.
     */
    public $id;

    /**
     * The durable identity this record is keyed by.
     *
     * @var string
     */
    public $email;

    /**
     * The WP user this email belongs to, if any: set whenever the email is used while signed in (an order, the account
     * page).
     *
     * @var int|null
     */
    public $wp_user_id;

    /**
     * Display name: the most recent one given, since a buyer's name can change.
     *
     * @var string|null
     */
    public $name;

    /**
     * Phone number: the most recent one given.
     *
     * @var string|null
     */
    public $phone;

    /**
     * Orders placed under this email, not counting drafts or cancelled ones.
     *
     * @var int
     */
    public $total_orders;

    /**
     * What this customer has paid, less refunds, in the store's currency.
     *
     * @var float
     */
    public $total_spent;

    /**
     * When their newest order was placed, kept here so the admin list can sort by it without a join.
     *
     * @var string|null MySQL datetime string.
     */
    public $last_order_at;

    /**
     * First-seen timestamp - set once, at creation.
     *
     * @var string|null MySQL datetime string, once persisted.
     */
    public $created_at;

    /**
     * Last-updated timestamp.
     *
     * @var string|null MySQL datetime string, once persisted.
     */
    public $updated_at;

    /**
     * Customer constructor.
     *
     * @param int|null    $id            Null for a customer not yet persisted.
     * @param string      $email         The durable identity this record is keyed by.
     * @param int|null    $wp_user_id    The WP user id this email currently belongs to, if any.
     * @param string|null $name          Display name.
     * @param string|null $phone         Phone number.
     * @param int         $total_orders  Orders placed under this email.
     * @param float       $total_spent   What the customer has paid, less refunds.
     * @param string|null $last_order_at When their newest order was placed.
     * @param string|null $created_at    First-seen timestamp.
     * @param string|null $updated_at    Last-updated timestamp.
     */
    public function __construct(
        $id,
        $email,
        $wp_user_id = null,
        $name = null,
        $phone = null,
        $total_orders = 0,
        $total_spent = 0.0,
        $last_order_at = null,
        $created_at = null,
        $updated_at = null
    ) {
        $this->id            = $id;
        $this->email         = $email;
        $this->wp_user_id    = $wp_user_id;
        $this->name          = $name;
        $this->phone         = $phone;
        $this->total_orders  = $total_orders;
        $this->total_spent   = $total_spent;
        $this->last_order_at = $last_order_at;
        $this->created_at    = $created_at;
        $this->updated_at    = $updated_at;
    }
}
