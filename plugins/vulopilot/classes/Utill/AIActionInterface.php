<?php
/**
 * AIActionInterface file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Utill;

use VuloPilot\AiAssistant\AIResponse;
use VuloPilot\AiAssistant\ActionPreview;
use VuloPilot\AiAssistant\ActionExecutionResult;

defined( 'ABSPATH' ) || exit;

/**
 * Interface for an action the AI assistant can run.
 *
 * @since 1.0.0
 */
interface AIActionInterface {

	/**
	 * @return string Unique, stable action id.
	 */
	public function get_id(): string;

	/**
	 * @return string Human-readable label.
	 */
	public function get_label(): string;

	/**
	 * @return string 'free' or 'pro'.
	 */
	public function get_tier(): string;

	/**
	 * How much this action's own execute() can change on the site.
	 *
	 * @return string One of Impact::LOW/MEDIUM/HIGH.
	 */
	public function get_risk_level(): string;

	/**
	 * Validates and normalizes the raw user-supplied input.
	 *
	 * @param array $input Raw input.
	 * @return array Validated/normalized input.
	 * @throws VuloPilotException When input is invalid.
	 */
	public function validate_input( array $input ): array;

	/**
	 * Builds the chat-style message list to send to the AI service.
	 *
	 * @param array $input Validated input.
	 * @return array
	 */
	public function build_prompt( array $input ): array;

	/**
	 * Parses the raw AI response into this action's output shape.
	 *
	 * @param AIResponse $response Raw AI response.
	 * @return array Parsed output.
	 */
	public function parse_response( AIResponse $response ): array;

	/**
	 * Validates the parsed output before it's shown to the user as a preview.
	 *
	 * @param array $output Parsed output.
	 * @param array $input  Validated input.
	 * @return void
	 * @throws VuloPilotException When output is invalid.
	 */
	public function validate_output( array $output, array $input ): void;

	/**
	 * Builds the human-facing preview shown before approval.
	 *
	 * @param array $output Validated output.
	 * @param array $input  Validated input.
	 * @return ActionPreview
	 */
	public function build_preview( array $output, array $input ): ActionPreview;

	/**
	 * Applies the output as a real WordPress mutation.
	 *
	 * @param array $output Validated output.
	 * @param array $input  Validated input.
	 * @return ActionExecutionResult
	 */
	public function execute( array $output, array $input ): ActionExecutionResult;

	/**
	 * Reverses a previously executed action using its stored snapshot.
	 *
	 * @param array $snapshot Snapshot captured by execute()'s ActionExecutionResult.
	 * @return void
	 */
	public function rollback( array $snapshot ): void;
}
