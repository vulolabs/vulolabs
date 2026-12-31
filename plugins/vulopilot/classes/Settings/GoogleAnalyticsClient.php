<?php
namespace VuloPilot\Settings;

defined( 'ABSPATH' ) || exit;

/**
 * Real Google Analytics Admin API client.
 *
 * @since 1.0.0
 */
class GoogleAnalyticsClient {

	private const ACCOUNT_SUMMARIES_URL = 'https://analyticsadmin.googleapis.com/v1beta/accountSummaries';

	private const DATA_STREAMS_URL = 'https://analyticsadmin.googleapis.com/v1beta/%s/dataStreams';

	/** A different real Google API entirely from the two above (GA4 Data API, not Admin API). */
	private const RUN_REPORT_URL = 'https://analyticsdata.googleapis.com/v1beta/%s:runReport';

	/**
	 * @var GoogleServicesConnection
	 */
	private GoogleServicesConnection $connection;

	/**
	 * @param GoogleServicesConnection|null $connection Defaults to a new instance (injectable for tests).
	 */
	public function __construct( ?GoogleServicesConnection $connection = null ) {
		$this->connection = $connection ?? new GoogleServicesConnection();
	}

	/**
	 * Real `GET .../v1beta/accountSummaries`.
	 *
	 * @return array
	 */
	public function list_account_summaries() {
		$token = $this->connection->get_valid_access_token();

		if ( ! $token ) {
			return new \WP_Error( 'vulopilot_ga4_not_connected', __( 'Not connected to Google.', 'vulopilot' ), array( 'status' => 400 ) );
		}

		$response = wp_remote_get(
			self::ACCOUNT_SUMMARIES_URL . '?pageSize=200',
			array(
				'timeout' => 15,
				'headers' => array( 'Authorization' => 'Bearer ' . $token ),
			)
		);

		if ( is_wp_error( $response ) ) {
			return $response;
		}

		if ( 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			return new \WP_Error( 'vulopilot_ga4_accounts_failed', __( 'Could not fetch your Google Analytics accounts.', 'vulopilot' ), array( 'status' => 502 ) );
		}

		$body = json_decode( (string) wp_remote_retrieve_body( $response ), true );

		return array_map(
			static fn( $summary ) => array(
				'account_id'   => str_replace( 'accounts/', '', (string) ( $summary['account'] ?? '' ) ),
				'account_name' => $summary['displayName'] ?? '',
				'properties'   => array_map(
					static fn( $property ) => array(
						'property_id'   => str_replace( 'properties/', '', (string) ( $property['property'] ?? '' ) ),
						'property_name' => $property['displayName'] ?? '',
					),
					$summary['propertySummaries'] ?? array()
				),
			),
			$body['accountSummaries'] ?? array()
		);
	}

	/**
	 * Lists a property's web data streams.
	 *
	 * @param string $property_id A real `property_id` from `list_account_summaries()`.
	 * @return array|\WP_Error
	 */
	public function list_data_streams( string $property_id ) {
		$token = $this->connection->get_valid_access_token();

		if ( ! $token ) {
			return new \WP_Error( 'vulopilot_ga4_not_connected', __( 'Not connected to Google.', 'vulopilot' ), array( 'status' => 400 ) );
		}

		$response = wp_remote_get(
			sprintf( self::DATA_STREAMS_URL, 'properties/' . $property_id ) . '?pageSize=200',
			array(
				'timeout' => 15,
				'headers' => array( 'Authorization' => 'Bearer ' . $token ),
			)
		);

		if ( is_wp_error( $response ) ) {
			return $response;
		}

		if ( 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			return new \WP_Error( 'vulopilot_ga4_streams_failed', __( 'Could not fetch this property’s data streams.', 'vulopilot' ), array( 'status' => 502 ) );
		}

		$body = json_decode( (string) wp_remote_retrieve_body( $response ), true );

		$streams = array_filter(
			(array) ( $body['dataStreams'] ?? array() ),
			static fn( $stream ) => ! empty( $stream['webStreamData']['measurementId'] )
		);

		return array_values(
			array_map(
				static fn( $stream ) => array(
					'data_stream_id' => str_replace( array( 'properties/' . $property_id . '/dataStreams/' ), '', (string) ( $stream['name'] ?? '' ) ),
					'display_name'   => $stream['displayName'] ?? '',
					'measurement_id' => $stream['webStreamData']['measurementId'] ?? '',
				),
				$streams
			)
		);
	}

	/**
	 * @param string $property_id A real `property_id`.
	 * @param string $start_date  `Y-m-d`.
	 * @param string $end_date    `Y-m-d`.
	 * @return array|\WP_Error `Y-m-d` => real session count, only for days GA4 actually returned a row.
	 */
	public function run_sessions_report( string $property_id, string $start_date, string $end_date ) {
		$token = $this->connection->get_valid_access_token();

		if ( ! $token ) {
			return new \WP_Error( 'vulopilot_ga4_not_connected', __( 'Not connected to Google.', 'vulopilot' ), array( 'status' => 400 ) );
		}

		$response = wp_remote_post(
			sprintf( self::RUN_REPORT_URL, 'properties/' . $property_id ),
			array(
				'timeout' => 30,
				'headers' => array(
					'Authorization' => 'Bearer ' . $token,
					'Content-Type'  => 'application/json',
				),
				'body'    => wp_json_encode(
					array(
						'dateRanges' => array(
							array(
								'startDate' => $start_date,
								'endDate'   => $end_date,
							),
						),
						'dimensions' => array( array( 'name' => 'date' ) ),
						'metrics'    => array( array( 'name' => 'sessions' ) ),
						'limit'      => 1000,
					)
				),
			)
		);

		if ( is_wp_error( $response ) ) {
			return $response;
		}

		if ( 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			return new \WP_Error( 'vulopilot_ga4_report_failed', __( 'Could not fetch your Google Analytics traffic.', 'vulopilot' ), array( 'status' => 502 ) );
		}

		$body = json_decode( (string) wp_remote_retrieve_body( $response ), true );

		$sessions_by_date = array();

		foreach ( (array) ( $body['rows'] ?? array() ) as $row ) {
			// GA4's own `YYYYMMDD` date-dimension format.
			$raw_date = (string) ( $row['dimensionValues'][0]['value'] ?? '' );

			if ( 8 !== strlen( $raw_date ) ) {
				continue;
			}

			$normalized_date = substr( $raw_date, 0, 4 ) . '-' . substr( $raw_date, 4, 2 ) . '-' . substr( $raw_date, 6, 2 );

			$sessions_by_date[ $normalized_date ] = (int) ( $row['metricValues'][0]['value'] ?? 0 );
		}

		return $sessions_by_date;
	}

	/**
	 * @param string $property_id A real `property_id`.
	 * @param string $start_date  `Y-m-d`.
	 * @param string $end_date    `Y-m-d`.
	 * @return array|\WP_Error Real channel label => real session count.
	 */
	public function run_channel_group_report( string $property_id, string $start_date, string $end_date ) {
		$token = $this->connection->get_valid_access_token();

		if ( ! $token ) {
			return new \WP_Error( 'vulopilot_ga4_not_connected', __( 'Not connected to Google.', 'vulopilot' ), array( 'status' => 400 ) );
		}

		$response = wp_remote_post(
			sprintf( self::RUN_REPORT_URL, 'properties/' . $property_id ),
			array(
				'timeout' => 30,
				'headers' => array(
					'Authorization' => 'Bearer ' . $token,
					'Content-Type'  => 'application/json',
				),
				'body'    => wp_json_encode(
					array(
						'dateRanges' => array(
							array(
								'startDate' => $start_date,
								'endDate'   => $end_date,
							),
						),
						'dimensions' => array( array( 'name' => 'sessionDefaultChannelGroup' ) ),
						'metrics'    => array( array( 'name' => 'sessions' ) ),
						'limit'      => 50,
					)
				),
			)
		);

		if ( is_wp_error( $response ) ) {
			return $response;
		}

		if ( 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			return new \WP_Error( 'vulopilot_ga4_report_failed', __( 'Could not fetch your Google Analytics traffic sources.', 'vulopilot' ), array( 'status' => 502 ) );
		}

		$body = json_decode( (string) wp_remote_retrieve_body( $response ), true );

		$sessions_by_channel = array();

		foreach ( (array) ( $body['rows'] ?? array() ) as $row ) {
			$channel = (string) ( $row['dimensionValues'][0]['value'] ?? '' );

			if ( '' === $channel ) {
				continue;
			}

			$sessions_by_channel[ $channel ] = (int) ( $row['metricValues'][0]['value'] ?? 0 );
		}

		return $sessions_by_channel;
	}
}
