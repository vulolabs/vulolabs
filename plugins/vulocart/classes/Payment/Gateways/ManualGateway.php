<?php
/**
 * ManualGateway class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Payment\Gateways;

use VuloCart\Payment\PaymentContext;
use VuloCart\Payment\PaymentGatewayInterface;
use VuloCart\Payment\PaymentResult;
use VuloCart\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Payment ManualGateway.
 *
 * The `manual` payment method (setting `enable_manual_payment`). `authorize()` never calls out anywhere, and the
 * resulting status is the Payments tab's `default_payment_status`. `capture()`, `refund()` and `cancel()` only
 * acknowledge: the money moves outside this software (on delivery, or a transfer the merchant reconciles by hand), and
 * the merchant records it by changing the order's payment status (Order\Rest's routes).
 *
 * @since 1.0.0
 */
class ManualGateway extends OfflineGateway {

    const ID      = 'manual';
    const SETTING = 'enable_manual_payment';

    /**
     * {@inheritDoc}
     */
    public function get_label(): string {
        return __( 'Manual / offline payment (pay on delivery, bank transfer, etc.)', 'vulocart' );
    }

    /**
     * {@inheritDoc}
     */
    public function authorize( PaymentContext $context ): PaymentResult {
        $settings = Utill::settings();
        $status   = (string) $settings['default_payment_status'];

        $is_paid = 'paid' === $status;

        return new PaymentResult(
            true,
            $is_paid ? PaymentResult::CAPTURED : PaymentResult::AUTHORIZED,
            null,
            $is_paid ? 0.0 : $context->amount,
            $is_paid ? $context->amount : 0.0
        );
    }
}
