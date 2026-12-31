<?php
/**
 * ReviewService class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Catalog\Review;

use VuloCart\EventDispatcher;
use VuloCart\Product\ProductService;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart ReviewService.
 *
 * Where Review business logic lives - backs `classes/RestAPI/Controllers/Reviews.php`. A review
 * (`array{id, product_id, customer_name, customer_email, rating, title, content, status, user_id, media,
 * created_at, updated_at}`) is a customer's rating/comment on one Product, with optional photos and videos
 * (ReviewMedia). Only a signed-in shopper can write one: its name and email are the account's. It is always created
 * as `STATUS_PENDING` and never shown on the storefront until an admin approves it (`moderate_review()`). It's a
 * plain array, built and read by this class and WPDBReviewRepository only - neither has behavior of its own, so it
 * doesn't need a class.
 *
 * @since 1.0.0
 */
class ReviewService {

    /**
     * Submitted, awaiting moderation - never shown on the storefront.
     *
     * @var string
     */
    const STATUS_PENDING = 'pending';

    /**
     * Moderated in, visible on the storefront.
     *
     * @var string
     */
    const STATUS_APPROVED = 'approved';

    /**
     * Moderated out - never shown.
     *
     * @var string
     */
    const STATUS_REJECTED = 'rejected';

    /**
     * The bound repository implementation.
     *
     * @var WPDBReviewRepository Resolved via ServiceContainer, not `new`d directly.
     */
    private $repository;

    /**
     * Used to check that a review's product_id references a real product.
     *
     * @var ProductService
     */
    private $product_service;

    /**
     * Broadcasts what happened after each mutation.
     *
     * @var EventDispatcher
     */
    private $events;

    /**
     * ReviewService constructor.
     *
     * @param WPDBReviewRepository $repository    Resolved via ServiceContainer, not `new`d directly.
     * @param ProductService       $product_service  Used to check that a review's product_id references a real product.
     * @param EventDispatcher      $events         Broadcasts what happened; never decides what should happen.
     */
    public function __construct( WPDBReviewRepository $repository, ProductService $product_service, EventDispatcher $events ) {
        $this->repository      = $repository;
        $this->product_service = $product_service;
        $this->events          = $events;
    }

    /**
     * Every known review status.
     *
     * @return string[]
     */
    public static function statuses(): array {
        return array(
            self::STATUS_PENDING,
            self::STATUS_APPROVED,
            self::STATUS_REJECTED,
        );
    }

    /**
     * Returns a page of reviews, optionally filtered.
     *
     * @param array{page?: int, per_page?: int, product_id?: int, status?: string} $args Pagination/filter args, already sanitized by the caller.
     * @return array{data: array[], total: int}
     */
    public function list_reviews( $args = array() ) {
        return $this->repository->paginate( $args );
    }

    /**
     * Counts reviews in each status bucket.
     *
     * @return array<string, int>
     */
    public function count_reviews_by_status() {
        return $this->repository->count_by_status();
    }

    /**
     * Rating figures the storefront shows for one product (approved reviews only).
     *
     * @param int $product_id Product id.
     * @return array{average: float, count: int, counts: array<int, int>}
     */
    public function rating_summary( $product_id ): array {
        return $this->repository->rating_summary( (int) $product_id );
    }

    /**
     * Submits a review, always as `STATUS_PENDING` whatever the caller sends, so it shows on the storefront only
     * once an admin approves it (moderate_review()). `POST /reviews` lets only signed-in shoppers call it.
     *
     * @param array{product_id: int, customer_name?: string, customer_email?: string, rating: int, title?: string, content?: string, user_id?: int, media?: int[]} $data Already-sanitized input.
     * @return array
     * @throws \InvalidArgumentException If $data['product_id'] doesn't reference a real product, or $data['rating'] isn't 1-5.
     */
    public function submit_review( array $data ): array {
        if ( ! $this->product_service->get_product( $data['product_id'] ) ) {
            throw new \InvalidArgumentException( 'Unknown product.' );
        }

        $rating = (int) $data['rating'];

        if ( $rating < 1 || $rating > 5 ) {
            throw new \InvalidArgumentException( 'Rating must be between 1 and 5.' );
        }

        $review = $this->repository->insert(
            array(
                'id'             => null,
                'product_id'     => $data['product_id'],
                'customer_name'  => isset( $data['customer_name'] ) ? $data['customer_name'] : null,
                'customer_email' => isset( $data['customer_email'] ) ? $data['customer_email'] : null,
                'rating'         => $rating,
                'title'          => isset( $data['title'] ) ? $data['title'] : null,
                'content'        => isset( $data['content'] ) ? $data['content'] : null,
                'status'         => self::STATUS_PENDING,
                'created_at'     => null,
                'updated_at'     => null,
                'user_id'        => isset( $data['user_id'] ) ? (int) $data['user_id'] : null,
                'media'          => isset( $data['media'] ) ? array_values( array_map( 'intval', (array) $data['media'] ) ) : array(),
            )
        );

        $this->events->dispatch( 'review_submitted', array( 'review' => $review ) );

        return $review;
    }

    /**
     * Moderates a review (approve/reject) and broadcasts
     * `review_moderated`.
     *
     * @param int    $id     Review id.
     * @param string $status One of `statuses()`'s values.
     * @return array|null Null if no review with this id exists.
     * @throws \InvalidArgumentException If $status isn't a known status.
     */
    public function moderate_review( $id, string $status ) {
        if ( ! in_array( $status, self::statuses(), true ) ) {
            throw new \InvalidArgumentException( 'Unknown review status.' );
        }

        $review = $this->repository->find( $id );

        if ( ! $review ) {
            return null;
        }

        $review['status'] = $status;
        $review            = $this->repository->update( $review );

        $this->events->dispatch( 'review_moderated', array( 'review' => $review ) );

        return $review;
    }

    /**
     * Deletes a review.
     *
     * @param int $id Review id.
     * @return bool True if a review was found and deleted.
     */
    public function delete_review( $id ): bool {
        $review = $this->repository->find( (int) $id );

        if ( $review && $review['media'] ) {
            ReviewMedia::delete( $review['media'] );
        }

        return $this->repository->delete( $id );
    }
}
