<?php
/**
 * ActionRegistry class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\AiCopilot;

use VuloPilot\Utill\AIActionInterface;

defined( 'ABSPATH' ) || exit;

/**
 * Registry of the actions the AI Copilot can run.
 *
 * @since 1.0.0
 */
class ActionRegistry {

	/**
	 * @var array
	 */
	private array $actions = array();

	/** ActionRegistry constructor. */
	public function __construct() {
		add_action( 'init', array( $this, 'register_actions' ), 20 );
	}

	/**
	 * @return void
	 */
	public function register_actions(): void {
		$action_classes = apply_filters( 'vulopilot_ai_action_sources', $this->get_default_action_classes() );

		foreach ( $action_classes as $action_class ) {
			if ( ! is_string( $action_class ) || ! class_exists( $action_class ) ) {
				continue;
			}

			$action = new $action_class();

			if ( ! $action instanceof AIActionInterface ) {
				continue;
			}

			$this->actions[ $action->get_id() ] = $action;
		}
	}

	/**
	 * @return string[]
	 */
	private function get_default_action_classes(): array {
		return array(
			Actions\ImproveReadabilityAction::class,
			Actions\GenerateBlogAction::class,
			// SEO module - closes MissingMetaDescriptionRule's fix loop.
			Actions\WriteMetaDescriptionAction::class,
			// One-Click Fix coverage pass for the SEO category.
			Actions\AddSubheadingsAction::class,
			Actions\DifferentiateDuplicateTitleAction::class,
			Actions\WritePostContentAction::class,
			Actions\AuditContentAction::class,
		);
	}

	/**
	 * @param string $action_id e.g. 'generate-alt'.
	 * @return AIActionInterface|null
	 */
	public function get_action( string $action_id ): ?AIActionInterface {
		return $this->actions[ $action_id ] ?? null;
	}

	/**
	 * @return array
	 */
	public function get_all_actions(): array {
		return $this->actions;
	}
}
