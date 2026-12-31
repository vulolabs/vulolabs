<?php
/**
 * RuleType class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Utill;

defined( 'ABSPATH' ) || exit;

/**
 * The kind of recommendation a rule produces.
 *
 * @since 1.0.0
 */
final class RuleType {

	const CRITICAL   = 'critical';
	const ERROR      = 'error';
	const WARNING    = 'warning';
	const SUGGESTION = 'suggestion';
}
