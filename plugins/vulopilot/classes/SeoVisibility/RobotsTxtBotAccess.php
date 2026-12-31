<?php
namespace VuloPilot\SeoVisibility;

defined( 'ABSPATH' ) || exit;

/**
 * Parses `/robots.txt` into per-user-agent Disallow groups, scoped to the known AI bot tokens (CrawlerTrafficLogger::get_bot_signatures()).
 *
 * @since 1.0.0
 */
class RobotsTxtBotAccess {

	private const REQUEST_TIMEOUT_SECONDS = 8;
	private const CACHE_KEY               = 'vulopilot_robots_txt_bot_groups';
	private const CACHE_TTL_SECONDS       = HOUR_IN_SECONDS;

	/**
	 * Clears the cached robots.txt groups.
	 *
	 * @return void
	 */
	public function clear_cache(): void {
		delete_transient( self::CACHE_KEY );
	}

	/**
	 * Disallow paths for one bot token.
	 *
	 * @param string $bot_token Literal User-Agent token, e.g. 'GPTBot'.
	 * @return string[] Disallow paths (may include '/').
	 */
	public function get_disallowed_paths_for_bot( string $bot_token ): array {
		return $this->resolve_from_groups( $this->get_groups(), $bot_token );
	}

	/**
	 * The actual "named group, or fall back to wildcard" resolution.
	 *
	 * @param array  $groups    Parsed robots.txt groups.
	 * @param string $bot_token Literal User-Agent token.
	 * @return string[]
	 */
	private function resolve_from_groups( array $groups, string $bot_token ): array {
		if ( isset( $groups[ $bot_token ] ) ) {
			return $groups[ $bot_token ];
		}

		return $groups['*'] ?? array();
	}

	/**
	 * @return array User-agent token => Disallow paths.
	 */
	private function get_groups(): array {
		$cached = get_transient( self::CACHE_KEY );

		if ( is_array( $cached ) ) {
			return $cached;
		}

		$groups   = array();
		$response = wp_remote_get(
			home_url( '/robots.txt' ),
			array(
				'timeout'   => self::REQUEST_TIMEOUT_SECONDS,
				'sslverify' => false,
			)
		);

		if ( ! is_wp_error( $response ) && 200 === wp_remote_retrieve_response_code( $response ) ) {
			$groups = $this->parse_groups( wp_remote_retrieve_body( $response ) );
		}

		set_transient( self::CACHE_KEY, $groups, self::CACHE_TTL_SECONDS );

		return $groups;
	}

	/**
	 * @param string $body robots.txt contents.
	 * @return array
	 */
	private function parse_groups( string $body ): array {
		$lines               = preg_split( '/\r\n|\r|\n/', $body );
		$current_agents      = array();
		$last_line_was_agent = false;
		$groups              = array();

		foreach ( (array) $lines as $line ) {
			$line = trim( (string) $line );

			if ( '' === $line || '#' === $line[0] ) {
				continue;
			}

			if ( preg_match( '/^user-agent:\s*(.+)$/i', $line, $matches ) ) {
				// A run of consecutive User-agent lines shares the rules that follow.
				if ( ! $last_line_was_agent ) {
					$current_agents = array();
				}

				$current_agents[]    = trim( $matches[1] );
				$last_line_was_agent = true;
				continue;
			}

			$last_line_was_agent = false;

			if ( empty( $current_agents ) || ! preg_match( '/^disallow:\s*(\S*)\s*$/i', $line, $matches ) ) {
				continue;
			}

			$path = trim( $matches[1] );

			if ( '' === $path ) {
				continue;
			}

			foreach ( $current_agents as $agent ) {
				$groups[ $agent ]   = $groups[ $agent ] ?? array();
				$groups[ $agent ][] = $path;
			}
		}

		return $groups;
	}
}
