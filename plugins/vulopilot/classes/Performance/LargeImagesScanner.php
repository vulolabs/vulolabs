<?php
namespace VuloPilot\Performance;

use VuloPilot\Utill\Finding;
use VuloPilot\Utill\Severity;
use VuloPilot\Utill\ScannerUtil;

defined( 'ABSPATH' ) || exit;

/**
 * Flags oversized image attachments.
 *
 * @since 1.0.0
 */
class LargeImagesScanner extends ScannerUtil {

	/** How many of the most recent image attachments to check per run. */
	private const BATCH_SIZE = 100;

	/** File size, in bytes, above which an image is worth flagging. */
	private const SIZE_THRESHOLD_BYTES = 512000; // 500KB.

	/**
	 * @inheritDoc
	 */
	public function get_id(): string {
		return 'large-images';
	}

	/**
	 * @inheritDoc
	 */
	public function get_label(): string {
		return __( 'Large Images', 'vulopilot' );
	}

	/**
	 * @inheritDoc
	 */
	public function get_category(): string {
		return 'performance';
	}

	/**
	 * @inheritDoc
	 */
	public function scan(): array {
		$settings = wp_parse_args( get_option( \VuloPilot\Utill::VULOPILOT_SETTINGS_KEY, array() ), \VuloPilot\Utill::VULOPILOT_SETTINGS_DEFAULTS );

		if ( empty( $settings['content_search_scans']['images']['enable'] ) ) {
			return array();
		}

		$findings    = array();
		$attachments = get_posts(
			array(
				'post_type'      => 'attachment',
				'post_mime_type' => 'image',
				'post_status'    => 'inherit',
				'posts_per_page' => self::BATCH_SIZE,
				'orderby'        => 'date',
				'order'          => 'DESC',
				'fields'         => 'ids',
			)
		);

		foreach ( $attachments as $attachment_id ) {
			$file_path = get_attached_file( $attachment_id );

			if ( ! $file_path || ! file_exists( $file_path ) ) {
				continue;
			}

			$file_size = filesize( $file_path );

			if ( $file_size <= self::SIZE_THRESHOLD_BYTES ) {
				continue;
			}

			$findings[] = new Finding(
				sprintf(
					/* translators: 1: image filename, 2: formatted file size, e.g. "1.4 MB". */
					__( 'Large image: %1$s (%2$s)', 'vulopilot' ),
					wp_basename( $file_path ),
					size_format( $file_size )
				),
				Severity::LOW,
				$this->get_category(),
				__( 'Large images slow down page loads, especially on mobile connections - consider compressing or resizing.', 'vulopilot' ),
				'attachment',
				(string) $attachment_id,
				array(
					'file_size_bytes' => $file_size,
					'recommended_fix' => array(
						__( 'Compress oversized images with a plugin (e.g. ShortPixel, Imagify) or before uploading.', 'vulopilot' ),
						__( 'Convert large images to a modern format like WebP or AVIF.', 'vulopilot' ),
						__( 'Resize images to the maximum dimension actually needed - avoid uploading full-resolution originals.', 'vulopilot' ),
						__( 'Re-run this scan after optimizing to confirm the file size has dropped.', 'vulopilot' ),
					),
				)
			);
		}

		return $findings;
	}
}
