<?php
/**
 * Module class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\AiCopilot;

defined( 'ABSPATH' ) || exit;

/**
 * VuloPilot AiCopilot module.
 *
 * @since 1.0.0
 */
class Module {

	/** Module constructor. */
	public function __construct() {
		new Abilities();
	}
}
