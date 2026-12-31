<?php
/**
 * CashOnDeliveryGateway class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Payment\Gateways;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Payment CashOnDeliveryGateway.
 *
 * Offline like BankTransferGateway: no external call, the merchant confirms by hand. It is its own gateway rather than
 * part of ManualGateway so it has its own toggle (`enable_cash_on_delivery`) and label, and a store can offer "pay on
 * delivery" and "any other offline payment" as two separate checkout options.
 *
 * @since 1.0.0
 */
class CashOnDeliveryGateway extends OfflineGateway {

    const ID      = 'cash-on-delivery';
    const SETTING = 'enable_cash_on_delivery';

    /**
     * {@inheritDoc}
     */
    public function get_label(): string {
        return __( 'Cash on delivery', 'vulocart' );
    }
}
