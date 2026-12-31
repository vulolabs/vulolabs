<?php
/**
 * ProGuard class file.
 *
 * @package VuloLabs\PluginLifecycle
 */

namespace VuloLabs\PluginLifecycle;

defined( 'ABSPATH' ) || exit;

/**
 * Turns off a Pro add-on that is older than its Free plugin needs, instead of letting it fatal.
 *
 * Built by the Free plugin, so it also covers Pro releases that predate it. Before any Free plugin
 * boots, it unhooks every callback defined in Pro's own code (Pro's vendor/ is kept, so its license
 * and updater still work) and, if given one, shows a notice asking for the update.
 */
class ProGuard {

	/** Before Free boots (WooCommerce fires `woocommerce_loaded` at plugins_loaded -1). */
	const PRIORITY = -1000;

	/** @var array{version_constant: string, required: string, pro_class: string, notice?: callable} */
	private $args;

	/**
	 * @param array $args 'version_constant' (Pro's version constant name), 'required' (lowest Pro
	 *                    version that works), 'pro_class' (Pro's main class) and, optionally, 'notice'
	 *                    (callable returning translated 'message' and 'button' strings).
	 */
	public function __construct( array $args ) {
		$this->args = $args;

		add_action( 'plugins_loaded', array( $this, 'check' ), self::PRIORITY );
	}

	/**
	 * @return void
	 */
	public function check() {
		$constant = $this->args['version_constant'];

		if ( ! defined( $constant ) || version_compare( (string) constant( $constant ), $this->args['required'], '>=' ) ) {
			return;
		}

		if ( ! class_exists( $this->args['pro_class'], false ) ) {
			return;
		}

		$root = self::plugin_root( ( new \ReflectionClass( $this->args['pro_class'] ) )->getFileName() );

		$this->remove_hooks( $root );

		if ( ! empty( $this->args['notice'] ) ) {
			add_action( 'admin_notices', array( $this, 'render_notice' ) );
		}
	}

	/**
	 * @return void
	 */
	public function render_notice() {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return;
		}

		$notice = call_user_func( $this->args['notice'] );

		printf(
			'<div class="notice notice-error"><p>%s</p><p><a class="button button-primary" href="%s">%s</a></p></div>',
			esc_html( $notice['message'] ),
			esc_url( admin_url( 'plugins.php' ) ),
			esc_html( $notice['button'] )
		);
	}

	/**
	 * The plugin folder a file belongs to: the nearest parent holding vendor/autoload.php.
	 *
	 * @param string $file Absolute path of a file in the plugin.
	 * @return string Normalized folder path with a trailing slash.
	 */
	private static function plugin_root( $file ) {
		$dir = dirname( $file );

		while ( ! file_exists( $dir . '/vendor/autoload.php' ) && dirname( $dir ) !== $dir ) {
			$dir = dirname( $dir );
		}

		if ( ! file_exists( $dir . '/vendor/autoload.php' ) ) {
			$dir = dirname( dirname( $file ) );
		}

		return trailingslashit( wp_normalize_path( $dir ) );
	}

	/**
	 * Removes every callback defined in the plugin's own code, outside its vendor/ folder.
	 *
	 * @param string $root Plugin folder, from plugin_root().
	 * @return void
	 */
	private function remove_hooks( $root ) {
		global $wp_filter;

		$vendor = $root . 'vendor/';
		$remove = array();

		foreach ( $wp_filter as $hook => $wp_hook ) {
			if ( in_array( $hook, array( 'before_woocommerce_init' ), true ) ) {
				continue;
			}

			foreach ( $wp_hook->callbacks as $priority => $callbacks ) {
				foreach ( $callbacks as $callback ) {
					foreach ( self::callback_files( $callback['function'] ) as $file ) {
						$file = wp_normalize_path( $file );

						if ( 0 === strpos( $file, $root ) && 0 !== strpos( $file, $vendor ) ) {
							$remove[] = array( $hook, $callback['function'], $priority );
							break;
						}
					}
				}
			}
		}

		foreach ( $remove as $args ) {
			remove_filter( $args[0], $args[1], $args[2] );
		}
	}

	/**
	 * Files a callback's code lives in: the function, method and object class, where known.
	 *
	 * @param mixed $callback A hook callback.
	 * @return string[]
	 */
	private static function callback_files( $callback ) {
		$files = array();

		try {
			if ( is_string( $callback ) && false !== strpos( $callback, '::' ) ) {
				$callback = explode( '::', $callback, 2 );
			}

			if ( is_array( $callback ) && 2 === count( $callback ) ) {
				$class   = is_object( $callback[0] ) ? get_class( $callback[0] ) : (string) $callback[0];
				$files[] = ( new \ReflectionClass( $class ) )->getFileName();

				if ( method_exists( $class, $callback[1] ) ) {
					$files[] = ( new \ReflectionMethod( $class, $callback[1] ) )->getFileName();
				}
			} elseif ( $callback instanceof \Closure || ( is_string( $callback ) && function_exists( $callback ) ) ) {
				$files[] = ( new \ReflectionFunction( $callback ) )->getFileName();
			} elseif ( is_object( $callback ) ) {
				$files[] = ( new \ReflectionClass( $callback ) )->getFileName();
			}
		} catch ( \ReflectionException $e ) {
			unset( $e );
		}

		return array_filter( $files );
	}
}
