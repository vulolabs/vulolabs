<?php
/**
 * Rest class file.
 *
 * @package VuloForm
 */

namespace VuloForm;

use VuloLabs\Logging\LogsController;

defined( 'ABSPATH' ) || exit;

/**
 * VuloForm Rest class - registers every controller.
 *
 * @since 1.0.0
 */
class Rest {

	/**
	 * Rest constructor.
	 */
	public function __construct() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * @return void
	 */
	public function register_routes() {
		$controllers = array(
			'overview'    => new Rest\Overview(),
			'forms'       => new Rest\Forms(),
			'submissions' => new Rest\Submissions(),
			'settings'    => new Rest\Settings(),
			'modules'     => new Rest\Modules(),
			'public'      => new Rest\PublicForms(),
			'migration'   => new Rest\Migration(),
			'logs'        => new LogsController( VuloForm()->logger, VuloForm()->rest_namespace ),
		);

		foreach ( (array) apply_filters( 'vuloform_rest_controllers', array() ) as $key => $controller ) {
			if ( $controller instanceof \WP_REST_Controller ) {
				$controllers[ $key ] = $controller;
			}
		}

		foreach ( $controllers as $controller ) {
			$controller->register_routes();
		}
	}
}
