<?php
/**
 * Admin class file.
 *
 * @package VuloCart
 */

namespace VuloCart;

defined( 'ABSPATH' ) || exit;

/**
 * Registers VuloCart's admin menus and the pages the React admin app mounts on (FrontendScripts loads the app).
 *
 * The main "VuloCart" menu has one submenu entry per tab (Dashboard, Reports, Reviews, Settings), each pointing to
 * `vulocart#&tab={tab}`. The part after `#` never reaches the server, so every entry loads the same page
 * (render_admin_page()); the client-side route registry (src/routeRegistry.ts, src/routes.ts, src/app.tsx) reads `tab`
 * from `location.hash` to decide what to show.
 *
 * Orders, Products, Customers and Marketing have their own top-level menus. Inventory is a submenu of Products, and
 * Shipping, AI and Workflows of the "VuloCart" menu, each with its own page slug (they are separate screens, not tabs).
 * Analytics has no menu entry of its own: it is part of the dashboard. See the add_*_menu() methods below.
 *
 * @class       Admin class
 * @version     1.0.0
 * @author      VuloLabs
 */
class Admin {

    /**
     * Admin constructor.
     */
    public function __construct() {
        add_action( 'admin_menu', array( $this, 'add_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_orders_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_products_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_customers_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_inventory_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_shipping_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_ai_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_workflows_menu' ) );
        add_action( 'admin_menu', array( $this, 'add_marketing_menu' ) );
        add_action( 'admin_menu', array( $this, 'order_submenu' ), 999 );
        add_filter( 'submenu_file', array( $this, 'highlight_current_submenu' ) );
    }

    /**
     * Registers the VuloCart top-level admin page and its tab submenus.
     *
     * @return void
     */
    public function add_menu() {
        $hook_suffix = add_menu_page(
            'VuloCart',
            'VuloCart',
            'manage_options',
            'vulocart',
            array( $this, 'render_admin_page' ),
            'dashicons-cart',
            56.8
        );

        $tabs = array( 'dashboard' => __( 'Dashboard', 'vulocart' ) );

        // Reports reads orders, so its tab exists while the Order module is on.
        if ( VuloCart()->modules->is_active( 'order' ) ) {
            $tabs['reports'] = __( 'Reports', 'vulocart' );
        }

        // Reviews is the ProductReviews module: its tab exists while the module is on.
        if ( VuloCart()->modules->is_active( 'product-reviews' ) ) {
            $tabs['reviews'] = __( 'Reviews', 'vulocart' );
        }

        $tabs['settings'] = __( 'Settings', 'vulocart' );

        foreach ( $tabs as $slug => $label ) {
            add_submenu_page(
                'vulocart',
                $label,
                $label,
                'manage_options',
                'vulocart#&tab=' . $slug,
                '__return_null'
            );
        }

        // add_menu_page() always adds a first submenu item that repeats the parent title ("VuloCart") and duplicates
        // the explicit "Dashboard" tab, so it is removed.
        remove_submenu_page( 'vulocart', 'vulocart' );

        // Removing the submenu above means get_admin_page_title() can no longer match this
        // page's slug against any submenu entry, so core's $title global is left null - set it
        // ourselves before admin-header.php runs its strip_tags( $title ).
        add_action(
            "load-{$hook_suffix}",
            function () {
                global $title;
                if ( empty( $title ) ) {
                    $title = __( 'VuloCart', 'vulocart' ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- core left it null, see above.
                }
            }
        );
    }

    /**
     * Puts the VuloCart submenu in its intended order. The entries are registered by separate methods (and Pro
     * adds more), so registration order alone cannot give this order; this runs after all of them.
     * Anything not listed (an entry a Pro module adds) sits just before Settings.
     *
     * @return void
     */
    public function order_submenu() {
        global $submenu;

        if ( empty( $submenu['vulocart'] ) ) {
            return;
        }

        $order = array(
            'vulocart#&tab=dashboard',
            'vulocart#&tab=reports',
            'ai',
            'workflows',
            'workflows&view=webhooks',
            'workflows&view=emails',
            'shipping',
            'vulocart#&tab=reviews',
        );

        $last = 'vulocart#&tab=settings';
        $rank = static function ( $item ) use ( $order, $last ) {
            $position = array_search( $item[2], $order, true );

            if ( false !== $position ) {
                return $position;
            }

            return $last === $item[2] ? 1000 : 500;
        };

        $items = array_values( $submenu['vulocart'] );

        usort(
            $items,
            static function ( $a, $b ) use ( $rank ) {
                return $rank( $a ) <=> $rank( $b );
            }
        );

        $submenu['vulocart'] = $items; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- reordering core's own menu array is the supported way to order submenus.
    }

    /**
     * Registers Orders as its own top-level admin menu, separate from the "VuloCart" menu.
     *
     * "All Orders" and "Add New" are the only submenus. Draft and refunded orders are reached with the status pills
     * on the orders list itself (`&filter=draft` / `&filter=refunds` still preselect them), not their own menu items.
     *
     * @return void
     */
    public function add_orders_menu() {
        add_menu_page(
            __( 'VuloCart Orders', 'vulocart' ),
            __( 'Orders', 'vulocart' ),
            'manage_options',
            'orders',
            array( $this, 'render_orders_admin_page' ),
            'dashicons-list-view',
            56.4
        );

        add_submenu_page(
            'orders',
            __( 'All orders', 'vulocart' ),
            __( 'All orders', 'vulocart' ),
            'manage_options',
            'orders',
            array( $this, 'render_orders_admin_page' )
        );

        add_submenu_page(
            'orders',
            __( 'Add new', 'vulocart' ),
            __( 'Add new', 'vulocart' ),
            'manage_options',
            'orders&action=add',
            array( $this, 'render_orders_admin_page' )
        );
    }

    /**
     * Registers Products as its own top-level admin menu, separate from the "VuloCart" menu.
     *
     * "All Products" and "Add New" use the same `products` page slug; `&action=add` is only a query-string addition.
     * Categories, Collections, Brands, Tags, Attributes and Product types work the same way through `&view=`.
     * `src/pages/Products/Products.tsx` reads `action`, `id` and `view` to decide which screen to render.
     *
     * @return void
     */
    public function add_products_menu() {
        add_menu_page(
            __( 'VuloCart Products', 'vulocart' ),
            __( 'Products', 'vulocart' ),
            'manage_options',
            'products',
            array( $this, 'render_products_admin_page' ),
            'dashicons-archive',
            56.1
        );

        add_submenu_page(
            'products',
            __( 'All products', 'vulocart' ),
            __( 'All products', 'vulocart' ),
            'manage_options',
            'products',
            array( $this, 'render_products_admin_page' )
        );

        add_submenu_page(
            'products',
            __( 'Add new', 'vulocart' ),
            __( 'Add new', 'vulocart' ),
            'manage_options',
            'products&action=add',
            array( $this, 'render_products_admin_page' )
        );

        $sub_views = array(
            'categories'    => __( 'Categories', 'vulocart' ),
            'collections'   => __( 'Collections', 'vulocart' ),
            'brands'        => __( 'Brands', 'vulocart' ),
            'tags'          => __( 'Tags', 'vulocart' ),
            'attributes'    => __( 'Attributes', 'vulocart' ),
            'product-types' => __( 'Product types', 'vulocart' ),
        );

        foreach ( $sub_views as $slug => $label ) {
            add_submenu_page(
                'products',
                $label,
                $label,
                'manage_options',
                'products&view=' . $slug,
                array( $this, 'render_products_admin_page' )
            );
        }
    }

    /**
     * Registers Customers as its own top-level admin menu, separate from the "VuloCart" menu (a customer is a stored
     * entity, `Customer\Customer`).
     *
     * Pro modules extend the customer detail view through the `vulocart_customer_detail_sections` filter
     * (`src/pages/Customers/CustomerDetail.tsx`). Wishlist, saved carts, groups, segments, loyalty and communication
     * history live in vulocart-pro's CustomerGrowth module.
     *
     * @return void
     */
    public function add_customers_menu() {
        add_menu_page(
            __( 'VuloCart Customers', 'vulocart' ),
            __( 'Customers', 'vulocart' ),
            'manage_options',
            'customers',
            array( $this, 'render_customers_admin_page' ),
            'dashicons-groups',
            56.5
        );

        add_submenu_page(
            'customers',
            __( 'All customers', 'vulocart' ),
            __( 'All customers', 'vulocart' ),
            'manage_options',
            'customers',
            array( $this, 'render_customers_admin_page' )
        );

        add_submenu_page(
            'customers',
            __( 'Add new customer', 'vulocart' ),
            __( 'Add new', 'vulocart' ),
            'manage_options',
            'customers&action=add',
            array( $this, 'render_customers_admin_page' )
        );
    }

    /**
     * Registers Inventory as a submenu of Products (page slug `inventory`, after Products' own items). Its tabs
     * (`&view=`) are the overview and stock levels, which the free plugin draws, and warehouses, suppliers, purchase
     * orders and the rest, which vulocart-pro's Inventory module fills in through `vulocart_inventory_view`.
     *
     * @return void
     */
    public function add_inventory_menu() {
        add_submenu_page(
            'products',
            __( 'VuloCart Inventory', 'vulocart' ),
            __( 'Inventory', 'vulocart' ),
            'manage_options',
            'inventory',
            array( $this, 'render_inventory_admin_page' )
        );
    }

    /**
     * Registers Shipment (page slug `shipping`) as a submenu of VuloCart. Shipments, returns and pickup are its tabs
     * (`&view=`), filled in by vulocart-pro's Shipping module through `vulocart_fulfillment_view`. Zones, rates and
     * packaging are configuration, so they live in Settings → Shipping.
     *
     * @return void
     */
    public function add_shipping_menu() {
        add_submenu_page(
            'vulocart',
            __( 'VuloCart Shipment', 'vulocart' ),
            __( 'Shipment', 'vulocart' ),
            'manage_options',
            'shipping',
            array( $this, 'render_shipping_admin_page' )
        );
    }

    /**
     * Registers AI as a submenu of VuloCart (page slug `ai`): the assistant chat and the AI tools, each a card that
     * vulocart-pro's AI module draws through `vulocart_ai_view`. An old `&view=catalog|checkout|support|search` link
     * scrolls to that tool.
     *
     * @return void
     */
    public function add_ai_menu() {
        add_submenu_page(
            'vulocart',
            __( 'VuloCart AI', 'vulocart' ),
            __( 'AI', 'vulocart' ),
            'manage_options',
            'ai',
            array( $this, 'render_ai_admin_page' )
        );
    }

    /**
     * Registers Workflows as a submenu of VuloCart. The page slug is `workflows`, and the editor and run links use
     * `&view=edit|runs&id=`. The free plugin has no view of its own here: the list, editor and run history belong to
     * vulocart-pro's WorkflowBuilder module, which plugs into `vulocart_workflows_view`.
     *
     * @return void
     */
    public function add_workflows_menu() {
        add_submenu_page(
            'vulocart',
            __( 'VuloCart Workflows', 'vulocart' ),
            __( 'Workflows', 'vulocart' ),
            'manage_options',
            'workflows',
            array( $this, 'render_workflows_admin_page' )
        );

        // vulocart-pro's Webhooks module, on the same page.
        add_submenu_page(
            'vulocart',
            __( 'VuloCart Webhooks', 'vulocart' ),
            __( 'Webhooks', 'vulocart' ),
            'manage_options',
            'workflows&view=webhooks',
            array( $this, 'render_workflows_admin_page' )
        );

        // vulocart-pro's Email Design module, on the same page.
        add_submenu_page(
            'vulocart',
            __( 'VuloCart Emails', 'vulocart' ),
            __( 'Emails', 'vulocart' ),
            'manage_options',
            'workflows&view=emails',
            array( $this, 'render_workflows_admin_page' )
        );
    }

    /**
     * Registers Marketing as its own top-level admin menu with one submenu item per feature. The free plugin owns the
     * menu and the frame, so every item is listed whether or not Pro is installed, licensed or the module is on. Each
     * page is filled through `vulocart_marketing_view` (Coupons by the free Marketing module, the rest by
     * vulocart-pro); until it is, the page shows its sample-data preview.
     *
     * Coupons takes the parent's own slug, so the bare `?page=marketing` is the Coupons item rather than a separate
     * "Marketing" entry that showed Coupons a second time.
     *
     * @return void
     */
    public function add_marketing_menu() {
        add_menu_page(
            __( 'VuloCart Marketing', 'vulocart' ),
            __( 'Marketing', 'vulocart' ),
            'manage_options',
            'marketing',
            array( $this, 'render_marketing_admin_page' ),
            'dashicons-megaphone',
            56.7
        );

        $items = array(
            'marketing'                          => __( 'Coupons', 'vulocart' ),
            'marketing&view=pricing-rules'       => __( 'Pricing rules', 'vulocart' ),
            'marketing&view=order-bumps'         => __( 'Order bumps', 'vulocart' ),
            'marketing&view=gift-cards'          => __( 'Gift cards', 'vulocart' ),
            'marketing&view=abandoned-checkouts' => __( 'Cart abandoned', 'vulocart' ),
            'marketing&view=checkout-links'      => __( 'Payment links', 'vulocart' ),
            'marketing&view=affiliates'          => __( 'Affiliates', 'vulocart' ),
        );

        foreach ( $items as $slug => $label ) {
            add_submenu_page( 'marketing', $label, $label, 'manage_options', $slug, array( $this, 'render_marketing_admin_page' ) );
        }
    }

    /**
     * Renders the mount point the React bundle attaches to. The element needs the id and class `admin-main-wrapper`,
     * because the shared admin stylesheet applies its full-height page and `#wpcontent` reset rules to exactly that
     * id.
     *
     * @return void
     */
    public function render_admin_page() {
        echo '<div id="admin-main-wrapper" class="admin-main-wrapper"></div>';
    }

    /**
     * Renders the Orders app's mount point. Each top-level page has its own root element id, so src/index.tsx knows
     * which app to render (see its docblock).
     *
     * @return void
     */
    public function render_orders_admin_page() {
        echo '<div id="vulocart-orders-admin-root"></div>';
    }

    /**
     * Renders the Products app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_products_admin_page() {
        echo '<div id="vulocart-products-admin-root"></div>';
    }

    /**
     * Renders the Customers app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_customers_admin_page() {
        echo '<div id="vulocart-customers-admin-root"></div>';
    }

    /**
     * Renders the Inventory app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_inventory_admin_page() {
        echo '<div id="vulocart-inventory-admin-root"></div>';
    }

    /**
     * Renders the Shipping app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_shipping_admin_page() {
        echo '<div id="vulocart-shipping-admin-root"></div>';
    }

    /**
     * Renders the AI app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_ai_admin_page() {
        echo '<div id="vulocart-ai-admin-root"></div>';
    }

    /**
     * Renders the Marketing app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_marketing_admin_page() {
        echo '<div id="vulocart-marketing-admin-root"></div>';
    }

    /**
     * Renders the Workflows app's mount point (see render_orders_admin_page()).
     *
     * @return void
     */
    public function render_workflows_admin_page() {
        echo '<div id="vulocart-workflows-admin-root"></div>';
    }

    /**
     * Keeps the right submenu item highlighted on `&view=` and `&action=add` screens. Those items are registered with
     * slugs like `products&view=collections`, but WordPress matches the active item against the `page` query value
     * alone, which never equals such a slug, so the first item ("All products") would look selected instead. Returns
     * the registered slug that matches the current `view`/`action`, when there is one.
     *
     * @param string|null $submenu_file Submenu file WordPress resolved.
     * @return string|null
     */
    public function highlight_current_submenu( $submenu_file ) {
        global $submenu;

        $page = sanitize_key( (string) filter_input( INPUT_GET, 'page', FILTER_UNSAFE_RAW ) );

        if ( ! in_array( $page, array( 'products', 'orders', 'customers', 'inventory', 'shipping', 'ai', 'workflows', 'marketing' ), true ) ) {
            return $submenu_file;
        }

        // Inventory's items are in the Products menu; Workflows, AI and others' in the VuloCart menu.
        $items = ! empty( $submenu[ $page ] ) ? $submenu[ $page ] : ( $submenu[ 'inventory' === $page ? 'products' : 'vulocart' ] ?? array() );

        $candidates = array();

        $view = sanitize_key( (string) filter_input( INPUT_GET, 'view', FILTER_UNSAFE_RAW ) );

        // The messages of one webhook are a page inside Webhooks.
        if ( 'webhook-deliveries' === $view ) {
            $view = 'webhooks';
        }

        if ( '' !== $view ) {
            $candidates[] = $page . '&view=' . $view;
        }

        if ( 'add' === sanitize_key( (string) filter_input( INPUT_GET, 'action', FILTER_UNSAFE_RAW ) ) ) {
            $candidates[] = $page . '&action=add';
        }

        $registered = wp_list_pluck( $items, 2 );

        foreach ( $candidates as $candidate ) {
            if ( in_array( $candidate, $registered, true ) ) {
                return $candidate;
            }
        }

        return $submenu_file;
    }
}
