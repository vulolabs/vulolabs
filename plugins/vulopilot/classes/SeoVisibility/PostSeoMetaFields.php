<?php
namespace VuloPilot\SeoVisibility;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the post-editor metabox's own postmeta fields via `register_post_meta( ...,
 * 'show_in_rest' => true )`.
 *
 * @since 1.0.0
 */
class PostSeoMetaFields {

	/**
	 * Postmeta key strings, keyed by field name.
	 *
	 * @var array
	 */
	public const META_KEYS = array(
		'focus_keyword'                    => '_vulopilot_focus_keyword',
		'seo_title'                        => '_vulopilot_seo_title',
		'canonical_url'                    => '_vulopilot_canonical_url',
		'robots_noindex'                   => '_vulopilot_robots_noindex',
		'robots_nofollow'                  => '_vulopilot_robots_nofollow',
		'social_title'                     => '_vulopilot_social_title',
		'social_description'               => '_vulopilot_social_description',
		'social_image_id'                  => '_vulopilot_social_image_id',
		'schema_type'                      => '_vulopilot_schema_type',
		// Closes the Recommendations tab in the post-editor metabox for THIS post only.
		'recommendations_dismissed'        => '_vulopilot_recommendations_dismissed',
		// Same per-post "close" for the Content Intelligence panel's "Analyze your website" prompt.
		'analyze_website_prompt_dismissed' => '_vulopilot_analyze_website_prompt_dismissed',
		// "Keep Current Topic" on the Rethink-topic outcome, same panel - closes it for THIS post only.
		'rethink_topic_closed'             => '_vulopilot_rethink_topic_closed',
	);

	/**
	 * Post types the metabox appears on.
	 *
	 * @var string[]
	 */
	public const POST_TYPES = array( 'post', 'page', 'product' );

	/** PostSeoMetaFields constructor. */
	public function __construct() {
		add_action( 'init', array( $this, 'register_meta_fields' ) );
	}

	/**
	 * Registers every metabox field for both 'post' and 'page' post types.
	 *
	 * @return void
	 */
	public function register_meta_fields(): void {
		foreach ( self::POST_TYPES as $post_type ) {
			// 'page'/'product' don't support 'excerpt' by default, so the metabox's own Meta Description
			// field (which writes to `excerpt`, not postmeta) would silently fail to save without this.
			if ( ! post_type_supports( $post_type, 'excerpt' ) ) {
				add_post_type_support( $post_type, 'excerpt' );
			}

			register_post_meta(
				$post_type,
				self::META_KEYS['focus_keyword'],
				$this->string_field_args()
			);

			// The title shown in search results/`<title>`.
			register_post_meta( $post_type, self::META_KEYS['seo_title'], $this->string_field_args() );

			register_post_meta(
				$post_type,
				self::META_KEYS['canonical_url'],
				$this->string_field_args( 'esc_url_raw' )
			);

			register_post_meta( $post_type, self::META_KEYS['robots_noindex'], $this->boolean_field_args() );
			register_post_meta( $post_type, self::META_KEYS['robots_nofollow'], $this->boolean_field_args() );

			register_post_meta( $post_type, self::META_KEYS['social_title'], $this->string_field_args() );
			register_post_meta( $post_type, self::META_KEYS['social_description'], $this->string_field_args() );
			register_post_meta( $post_type, self::META_KEYS['social_image_id'], $this->integer_field_args() );
			register_post_meta( $post_type, self::META_KEYS['schema_type'], $this->string_field_args() );
			register_post_meta( $post_type, self::META_KEYS['recommendations_dismissed'], $this->boolean_field_args() );
			register_post_meta( $post_type, self::META_KEYS['analyze_website_prompt_dismissed'], $this->boolean_field_args() );
			register_post_meta( $post_type, self::META_KEYS['rethink_topic_closed'], $this->boolean_field_args() );

			// Registered so the Schema tab's JSON textarea saves via the same native save button. Malformed
			// JSON is kept as-is rather than wiped - losing someone's pasted markup on a typo is worse than
			// SchemaJsonLdRenderer's own is_array() guard skipping output until they fix it.
			register_post_meta(
				$post_type,
				'_vulopilot_schema_json',
				$this->string_field_args(
					static function ( $value ) {
						$value   = (string) $value;
						$decoded = json_decode( $value, true );

						return is_array( $decoded ) ? wp_json_encode( $decoded ) : $value;
					}
				)
			);
		}

		// 'page'-only meta key.
		register_post_meta(
			'page',
			'_vulopilot_landing_page',
			$this->boolean_field_args()
		);
	}

	/**
	 * Splits the comma-separated `focus_keyword` value into trimmed, non-empty keywords.
	 *
	 * @param string $raw The raw stored/submitted `focus_keyword` value.
	 * @return string[]
	 */
	public static function split_keywords( string $raw ): array {
		return array_values( array_filter( array_map( 'trim', explode( ',', $raw ) ) ) );
	}

	/**
	 * The first keyword, used by single-keyword checks like OnPageAnalyzer.
	 *
	 * @param string $raw The raw stored/submitted `focus_keyword` value.
	 * @return string
	 */
	public static function primary_keyword( string $raw ): string {
		return self::split_keywords( $raw )[0] ?? '';
	}

	/**
	 * Shared register_post_meta() args for every plain-string field.
	 *
	 * @param callable|string $sanitize_callback Defaults to sanitize_text_field.
	 * @return array
	 */
	private function string_field_args( $sanitize_callback = 'sanitize_text_field' ): array {
		return array(
			'type'              => 'string',
			'single'            => true,
			'default'           => '',
			'show_in_rest'      => true,
			'sanitize_callback' => $sanitize_callback,
			'auth_callback'     => array( $this, 'can_edit_post' ),
		);
	}

	/**
	 * Shared register_post_meta() args for the two robots toggle fields.
	 *
	 * @return array
	 */
	private function boolean_field_args(): array {
		return array(
			'type'          => 'boolean',
			'single'        => true,
			'default'       => false,
			'show_in_rest'  => true,
			'auth_callback' => array( $this, 'can_edit_post' ),
		);
	}

	/**
	 * The register_post_meta() args for the social image attachment id field.
	 *
	 * @return array
	 */
	private function integer_field_args(): array {
		return array(
			'type'          => 'integer',
			'single'        => true,
			'default'       => 0,
			'show_in_rest'  => true,
			'auth_callback' => array( $this, 'can_edit_post' ),
		);
	}

	/**
	 * The auth_callback every register_post_meta() call above passes.
	 *
	 * @param bool   $allowed  Whether the value is allowed to be edited.
	 * @param string $meta_key Meta key.
	 * @param int    $post_id  Post id.
	 * @return bool
	 */
	public function can_edit_post( bool $allowed, string $meta_key, int $post_id ): bool {
		return current_user_can( 'edit_post', $post_id );
	}
}
