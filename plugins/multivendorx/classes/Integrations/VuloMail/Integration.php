<?php
/**
 * Integration class file.
 *
 * @package MultiVendorX
 */

namespace MultiVendorX\Integrations\VuloMail;

use VuloLabs\Integrations\VuloMailIntegration;

defined( 'ABSPATH' ) || exit;

/**
 * Wires VuloMail in as MultiVendorX's email transport, when VuloMail happens to be active.
 * MultiVendorX never installs/activates VuloMail itself -- `VuloMailIntegration::send()` already
 * falls back to plain `wp_mail()` with this plugin's own template defaults when it isn't, and the
 * Email Template Customizer settings tab prompts to install it for further customization rather
 * than installing it silently. The one-time migration of a site's pre-5.0.21 admin email/SMS
 * settings into VuloMail's own connections lives in the sibling `Migration` class (triggered from
 * `Install.php`'s `do_migration()`). Also replaces `WC()->mailer()->emails[...]` as how
 * MultiVendorX sends the two admin emails that were still reaching for it -- those send mechanics
 * live in the shared `VuloMailIntegration`, so only MultiVendorX's own template defaults and
 * source tag are supplied here.
 *
 * @since 5.0.0
 */
class Integration extends VuloMailIntegration {

    /**
     * Integration constructor.
     */
    public function __construct() {
        new Templates();
    }

    /**
     * The install-state data the Email Template Customizer settings tab needs.
     *
     * @return array {installed, plugin_url, can_activate}
     */
    public static function get_admin_localize_data() {
        return self::build_install_state();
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
        return 'multivendorx';
    }
}
