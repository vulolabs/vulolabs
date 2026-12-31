<?php
/**
 * Integration class file.
 *
 * @package CatalogX
 */

namespace CatalogX\Integrations\VuloMail;

use VuloLabs\Integrations\VuloMailIntegration;

defined( 'ABSPATH' ) || exit;

/**
 * Wires VuloMail in as the enquiry email's editor when active, falling back to `wp_mail()` otherwise.
 *
 * @since 6.0.0
 */
class Integration extends VuloMailIntegration {

    /**
     * Integration constructor.
     */
    public function __construct() {
        new Templates();
    }

    /**
     * This plugin's own email template defaults.
     *
     * @return array
     */
    protected static function templates() {
        return Templates::defaults();
    }

    /**
     * Identifies this plugin as the sender.
     *
     * @return string
     */
    protected static function source() {
        return 'catalogx';
    }

    /**
     * Install state for the Email Customizer's enquiry email preview, localized server-side
     * instead of fetched over REST -- see the class docblock.
     *
     * @return array
     */
    public static function get_admin_localize_data() {
        // "Installed" means active -- VuloMail's classes only autoload while active.
        $installed = class_exists( '\VuloMail\VuloMail' );
        $available = $installed && class_exists( '\VuloMail\Templates\Registry' );

        $edit_url = '';

        if ( $available && \VuloMail\Templates\Registry::load( Templates::ENQUIRY ) ) {
            $edit_url = function_exists( 'vulomail_get_template_edit_url' )
                ? vulomail_get_template_edit_url( Templates::ENQUIRY )
                : admin_url( 'admin.php?page=vulomail#&tab=email-templates&template=' . Templates::ENQUIRY );
        }

        $default = Templates::defaults()[ Templates::ENQUIRY ];

        return array(
            'installed'     => $installed,
            'plugin_url'    => $installed ? admin_url( 'plugins.php' ) : admin_url( 'plugin-install.php?s=VuloMail&tab=search&type=term' ),
            'available'     => $available,
            'edit_url'      => $edit_url,
            'template_name' => Templates::ENQUIRY,
            // This plugin's own default subject/content -- the same fallback `send()` uses when
            // VuloMail isn't active -- so the not-installed preview can show the real template
            // instead of a blank guard card.
            'subject'       => $default['subject'],
            'content'       => $default['content'],
        );
    }
}
