<?php
namespace VuloPilot\SeoVisibility;

defined( 'ABSPATH' ) || exit;

/**
 * Rewrites WordPress core's native sitemap URLs from `/wp-sitemap.xml`/`/wp- sitemap-{provider}-{subtype}-{page}.xml` to the more familiar `/sitemap_index.xml`/`/{subtype}-sitemap{page}.xml`.
 *
 * @since 1.0.0
 */
class SitemapUrlRewriter {

	/**
	 * Bumped whenever this class's own rewrite rules change shape.
	 *
	 * @var string
	 */
	private const REWRITE_VERSION = '1';

	/**
	 * @var string
	 */
	private const REWRITE_VERSION_OPTION = 'vulopilot_sitemap_rewrite_version';

	/** SitemapUrlRewriter constructor. */
	public function __construct() {
		add_action( 'wp_sitemaps_init', array( $this, 'register_pretty_rewrites' ) );
		add_action( 'init', array( $this, 'maybe_flush_rewrite_rules' ), 20 );
		add_filter( 'query_vars', array( $this, 'register_query_var' ) );
		add_action( 'template_redirect', array( $this, 'redirect_legacy_url' ), 5 );
		add_filter( 'wp_sitemaps_index_entry', array( $this, 'filter_index_entry_loc' ), 10, 3 );

		// Real fix for a real WordPress core gotcha.
		add_filter( 'redirect_canonical', array( $this, 'bypass_canonical_redirect' ) );
	}

	/**
	 * @param string $redirect_url Core's own computed canonical redirect target.
	 * @return string|false
	 */
	public function bypass_canonical_redirect( $redirect_url ) {
		if ( get_query_var( 'sitemap' ) || get_query_var( 'sitemap-stylesheet' ) ) {
			return false;
		}

		return $redirect_url;
	}

	/**
	 * @param string[] $query_vars Core's own currently-registered public query vars.
	 * @return string[]
	 */
	public function register_query_var( $query_vars ) {
		$query_vars[] = 'vulopilot_legacy_sitemap';

		return $query_vars;
	}

	/**
	 * Pretty name per provider: the registered subtype name when one exists, else the provider name itself.
	 *
	 * @param string      $provider Real provider name.
	 * @param string|null $subtype  Real object subtype, or null/empty for a provider with none.
	 * @return string
	 */
	/**
	 * @return bool Whether the site uses pretty permalinks.
	 */
	private function uses_pretty_permalinks(): bool {
		return '' !== (string) get_option( 'permalink_structure' );
	}

	/**
	 * Whether the stored rewrite rules contain this class's own rules.
	 *
	 * @return bool
	 */
	private function pretty_rules_registered(): bool {
		$rules = get_option( 'rewrite_rules' );

		return is_array( $rules ) && isset( $rules['^sitemap_index\.xml$'] );
	}

	private function pretty_name( string $provider, ?string $subtype ): string {
		return $subtype ? $subtype : $provider;
	}

	/**
	 * Rewrites each real child sitemap's own `loc` on the INDEX page.
	 *
	 * @param array  $sitemap_entry  Core's own real sitemap-index entry (`['loc' => …]`).
	 * @param string $object_type    Core's own real generic object type (`post`/`term`/`user`).
	 * @param string $object_subtype Core's own real subtype name, empty for a provider with none.
	 * @return array
	 */
	public function filter_index_entry_loc( $sitemap_entry, $object_type, $object_subtype ) {
		// Pretty sitemap URLs are rewrite rules.
		if ( ! isset( $sitemap_entry['loc'] ) || ! $this->uses_pretty_permalinks() || ! $this->pretty_rules_registered() ) {
			return $sitemap_entry;
		}

		$paged = 1;

		if ( preg_match( '/-(\d+)\.xml$/', (string) $sitemap_entry['loc'], $matches ) ) {
			$paged = (int) $matches[1];
		}

		// Real `object_type` → real registry provider name, for the one real core provider with no real subtype.
		$name = $object_subtype ? $object_subtype : ( 'user' === $object_type ? 'users' : $object_type );

		$sitemap_entry['loc'] = home_url( '/' . $name . '-sitemap' . ( $paged > 1 ? $paged : '' ) . '.xml' );

		if ( ! isset( $sitemap_entry['lastmod'] ) && 'post' === $object_type && $object_subtype ) {
			$last_modified = get_lastpostmodified( 'gmt', $object_subtype );

			if ( $last_modified ) {
				$sitemap_entry['lastmod'] = wp_date( DATE_W3C, strtotime( $last_modified ) );
			}
		} elseif ( ! isset( $sitemap_entry['lastmod'] ) && 'term' === $object_type && $object_subtype ) {
			$last_modified = $this->get_last_modified_for_taxonomy( $object_subtype );

			if ( $last_modified ) {
				$sitemap_entry['lastmod'] = wp_date( DATE_W3C, strtotime( $last_modified ) );
			}
		}

		return $sitemap_entry;
	}

	/**
	 * Core has no `get_lastpostmodified()` equivalent scoped to a taxonomy, so this finds it directly.
	 *
	 * @param string $taxonomy Taxonomy slug.
	 * @return string Post's `post_modified_gmt`, or '' when nothing is published yet.
	 */
	private function get_last_modified_for_taxonomy( string $taxonomy ): string {
		$posts = get_posts(
			array(
				'post_type'      => 'any',
				'post_status'    => 'publish',
				'posts_per_page' => 1,
				'orderby'        => 'modified',
				'order'          => 'DESC',
				'fields'         => 'ids',
				'no_found_rows'  => true,
				'tax_query'      => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- one bounded, LIMIT 1 lookup for the sitemap index's own lastmod column.
					array(
						'taxonomy' => $taxonomy,
						'operator' => 'EXISTS',
					),
				),
			)
		);

		return $posts ? (string) get_post_field( 'post_modified_gmt', $posts[0] ) : '';
	}

	/**
	 * Registers the real new pretty-URL rewrite rules.
	 *
	 * @return void
	 */
	public function register_pretty_rewrites(): void {
		if ( ! $this->uses_pretty_permalinks() ) {
			return;
		}

		// Real new index route.
		add_rewrite_rule( '^sitemap_index\.xml$', 'index.php?sitemap=index', 'top' );

		// Real legacy index route - same real pattern core's own `WP_Sitemaps::register_rewrites()` already registers for `wp-sitemap.xml`.
		add_rewrite_rule(
			'^wp-sitemap\.xml$',
			'index.php?sitemap=index&vulopilot_legacy_sitemap=1',
			'top'
		);

		// Real legacy provider routes.
		add_rewrite_rule(
			'^wp-sitemap-([a-z]+?)-([a-z\d_-]+?)-(\d+?)\.xml$',
			'index.php?sitemap=$matches[1]&sitemap-subtype=$matches[2]&paged=$matches[3]&vulopilot_legacy_sitemap=1',
			'top'
		);
		add_rewrite_rule(
			'^wp-sitemap-([a-z]+?)-(\d+?)\.xml$',
			'index.php?sitemap=$matches[1]&paged=$matches[2]&vulopilot_legacy_sitemap=1',
			'top'
		);

		// Real new pretty provider routes.
		foreach ( wp_get_sitemap_providers() as $provider_name => $provider ) {
			$subtypes = $provider->get_object_subtypes();

			if ( empty( $subtypes ) ) {
				$this->add_pretty_provider_rules( $provider_name, null );
				continue;
			}

			foreach ( array_keys( $subtypes ) as $subtype_name ) {
				$this->add_pretty_provider_rules( $provider_name, $subtype_name );
			}
		}
	}

	/**
	 * @param string      $provider Real provider name.
	 * @param string|null $subtype  Real subtype name, or null for a provider with none.
	 * @return void
	 */
	private function add_pretty_provider_rules( string $provider, ?string $subtype ): void {
		$name       = preg_quote( $this->pretty_name( $provider, $subtype ), '/' );
		$subtype_qs = $subtype ? '&sitemap-subtype=' . $subtype : '';

		add_rewrite_rule(
			'^' . $name . '-sitemap\.xml$',
			"index.php?sitemap={$provider}{$subtype_qs}&paged=1",
			'top'
		);
		add_rewrite_rule(
			'^' . $name . '-sitemap(\d+)\.xml$',
			"index.php?sitemap={$provider}{$subtype_qs}&paged=\$matches[1]",
			'top'
		);
	}

	/**
	 * Flushes rewrite rules once, gated on `REWRITE_VERSION`, so new sitemap rules reach already-active installs.
	 *
	 * @return void
	 */
	public function maybe_flush_rewrite_rules(): void {
		if ( ! $this->uses_pretty_permalinks() ) {
			return;
		}

		$rules = get_option( 'rewrite_rules' );

		// Flush when the version changed, or when the stored rules no longer contain ours.
		if ( get_option( self::REWRITE_VERSION_OPTION ) === self::REWRITE_VERSION && ( ! is_array( $rules ) || isset( $rules['^sitemap_index\.xml$'] ) ) ) {
			return;
		}

		$this->flush_rules();
	}

	/**
	 * Rebuilds the rewrite rules with this class's sitemap rules included and records that it did.
	 *
	 * @return void
	 */
	private function flush_rules(): void {
		if ( ! $this->uses_pretty_permalinks() ) {
			return;
		}

		flush_rewrite_rules( false );
		update_option( self::REWRITE_VERSION_OPTION, self::REWRITE_VERSION, false );
	}

	/**
	 * Makes the next request rebuild the rewrite rules.
	 *
	 * @return void
	 */
	public function request_flush(): void {
		delete_option( self::REWRITE_VERSION_OPTION );
	}

	/**
	 * The real index sitemap URL as it actually resolves right now.
	 *
	 * @return string
	 */
	public function get_index_url(): string {
		return home_url( $this->uses_pretty_permalinks() && $this->pretty_rules_registered() ? '/sitemap_index.xml' : '/wp-sitemap.xml' );
	}

	/**
	 * Real 301 redirect from an old-shape sitemap URL to its real new pretty equivalent.
	 *
	 * @return void
	 */
	public function redirect_legacy_url(): void {
		if ( ! get_query_var( 'vulopilot_legacy_sitemap' ) ) {
			return;
		}

		$sitemap = sanitize_text_field( (string) get_query_var( 'sitemap' ) );
		$subtype = sanitize_text_field( (string) get_query_var( 'sitemap-subtype' ) );
		$paged   = absint( get_query_var( 'paged' ) );

		if ( 'index' === $sitemap ) {
			wp_safe_redirect( home_url( '/sitemap_index.xml' ), 301 );
			exit;
		}

		$name     = $this->pretty_name( $sitemap, $subtype ? $subtype : null );
		$new_path = '/' . $name . '-sitemap' . ( $paged > 1 ? $paged : '' ) . '.xml';

		wp_safe_redirect( home_url( $new_path ), 301 );
		exit;
	}
}
