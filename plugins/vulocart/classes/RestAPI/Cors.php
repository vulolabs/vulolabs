<?php
/**
 * Cors class file.
 *
 * @package VuloCart
 */

namespace VuloCart\RestAPI;

defined( 'ABSPATH' ) || exit;

/**
 * Adds CORS headers to the plugin's own REST namespace (`vulocart/v1`) so `@vulocart/sdk` can run on a domain other
 * than this WordPress site (a landing page, a separate app, plain HTML). Core WordPress routes are not affected.
 *
 * Any origin is allowed (`Access-Control-Allow-Origin: *`). The routes the SDK uses are public and guest-safe: they
 * are authenticated by a cart token or an order access token, never by a nonce, so cross-origin calls add no new
 * trust boundary.
 *
 * @since 1.0.0
 */
class Cors {

    /**
     * Cors constructor.
     */
    public function __construct() {
        // After WP core's `rest_send_cors_headers` (priority 10), so this plugin's `Access-Control-Allow-Origin: *`
        // replaces core's header instead of being replaced by it.
        add_filter( 'rest_pre_serve_request', array( $this, 'add_cors_headers' ), 15, 3 );
    }

    /**
     * Adds permissive CORS headers to every `vulocart/v1` REST response -
     * including OPTIONS preflight requests, which WordPress's REST server
     * already routes through this same filter for any registered route.
     *
     * @param bool             $served  Whether the request has already been served.
     * @param mixed            $result  Response object/error being served.
     * @param \WP_REST_Request $request Full request object.
     * @return bool Unmodified - this method only has a side effect (headers), it doesn't change whether/how the request is served.
     */
    public function add_cors_headers( $served, $result, $request ) {
        if ( 0 !== strpos( $request->get_route(), '/' . VuloCart()->rest_namespace ) ) {
            return $served;
        }

        header( 'Access-Control-Allow-Origin: *' );
        header( 'Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS' );
        header( 'Access-Control-Allow-Headers: Content-Type, X-Cart-Token' );
        header( 'Access-Control-Max-Age: 600' );

        // Core sends `Access-Control-Allow-Credentials: true`, which browsers reject with a wildcard origin. Nothing
        // here needs cookies (the SDK's routes use `X-Cart-Token` or order access tokens), so it is turned off.
        header( 'Access-Control-Allow-Credentials: false' );

        return $served;
    }
}
