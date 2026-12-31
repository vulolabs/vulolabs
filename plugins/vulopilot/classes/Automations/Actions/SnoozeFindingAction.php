<?php
/**
 * SnoozeFindingAction class file.
 *
 * @package VuloPilot
 */

namespace VuloPilot\Automations\Actions;

use VuloPilot\Utill\ActionInterface;
use VuloPilot\Automations\AutomationsRunResult;
use VuloPilot\Utill\Recommendation;
use VuloPilot\Utill\FindingRepository;

defined( 'ABSPATH' ) || exit;

/**
 * Automation action that snoozes a finding.
 *
 * @since 1.0.0
 */
class SnoozeFindingAction implements ActionInterface {

	/**
	 * @var FindingRepository
	 */
	private FindingRepository $findings;

	/**
	 * @param FindingRepository|null $findings Defaults to a new instance (injectable for tests).
	 */
	public function __construct( ?FindingRepository $findings = null ) {
		$this->findings = $findings ?? new FindingRepository();
	}

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'snooze-finding';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Snooze the finding', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function changes_site_state(): bool {
		// A real UPDATE to the finding's own status column when it succeeds.
		return true;
	}

	/**
	 * @inheritDoc
	 */
	public function execute( Recommendation $recommendation, array $config ): AutomationsRunResult {
		$object_type = $recommendation->get_object_type();
		$object_ref  = $recommendation->get_object_ref();

		if ( ! $object_type || ! $object_ref ) {
			return new AutomationsRunResult( false, $this->get_id(), __( 'This recommendation is not tied to a specific object; nothing to snooze.', 'vulopilot' ) );
		}

		$open_match = $this->findings->find_all(
			array(
				'object_type' => $object_type,
				'object_ref'  => $object_ref,
				'status'      => 'open',
				'per_page'    => 1,
			)
		);

		if ( empty( $open_match['data'] ) ) {
			return new AutomationsRunResult( false, $this->get_id(), __( 'No matching open finding was found.', 'vulopilot' ) );
		}

		$finding_id = (int) $open_match['data'][0]['id'];
		$updated    = $this->findings->update( $finding_id, array( 'status' => 'snoozed' ) );

		return new AutomationsRunResult(
			$updated,
			$this->get_id(),
			$updated
				? sprintf(
					/* translators: %d is the finding's own row id. */
					__( 'Finding #%d snoozed.', 'vulopilot' ),
					$finding_id
				)
				: __( 'Could not update the finding.', 'vulopilot' )
		);
	}
}
