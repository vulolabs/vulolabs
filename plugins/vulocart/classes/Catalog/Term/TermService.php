<?php
/**
 * TermService class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Catalog\Term;

use VuloCart\EventDispatcher;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart TermService.
 *
 * Categories, brands, collections and tags (`VuloCart()->term_service`), for the Terms REST controller
 * (`RestAPI\Controllers\Terms`). A term (`array{id, taxonomy, name, slug, parent_id, description, meta, created_at,
 * updated_at}`) is a category, brand, collection or tag (see Taxonomy); `parent_id` is used by categories only, and
 * `meta` holds what only one taxonomy needs, such as a brand's logo. It's a plain array, built and read by this class
 * and WPDBTermRepository only - neither has behavior of its own, so it doesn't need a class.
 *
 * @since 1.0.0
 */
class TermService {

    /**
     * The bound repository implementation.
     *
     * @var WPDBTermRepository Resolved via ServiceContainer, not `new`d directly.
     */
    private $repository;

    /**
     * Broadcasts what happened after each mutation.
     *
     * @var EventDispatcher
     */
    private $events;

    /**
     * TermService constructor.
     *
     * @param WPDBTermRepository $repository Resolved via ServiceContainer, not `new`d directly.
     * @param EventDispatcher    $events     Broadcasts what happened; never decides what should happen.
     */
    public function __construct( WPDBTermRepository $repository, EventDispatcher $events ) {
        $this->repository = $repository;
        $this->events     = $events;
    }

    /**
     * Fetches one term by id.
     *
     * @param int $id Term id.
     * @return array|null
     */
    public function get_term( $id ) {
        return $this->repository->find( $id );
    }

    /**
     * Lists every term in a taxonomy.
     *
     * @param string                                  $taxonomy One of Taxonomy's constants.
     * @param array{search?: string, parent_id?: int} $args     Filter args, already sanitized by the caller.
     * @return array[]
     * @throws \InvalidArgumentException If $taxonomy isn't known.
     */
    public function list_terms( string $taxonomy, array $args = array() ): array {
        if ( ! in_array( $taxonomy, Taxonomy::all(), true ) ) {
            throw new \InvalidArgumentException( 'Unknown taxonomy.' );
        }

        return $this->repository->list( $taxonomy, $args );
    }

    /**
     * Creates a term and broadcasts `term_created`. The slug is made from the name (`sanitize_title()`) unless one is
     * given, and gets `-2`, `-3`, ... while it is taken in the taxonomy, so no term is overwritten.
     *
     * @param array{taxonomy: string, name: string, slug?: string, parent_id?: int, description?: string, meta?: array<string, mixed>} $data Already-sanitized input.
     * @return array
     * @throws \InvalidArgumentException If $data['taxonomy'] isn't known.
     */
    public function create_term( array $data ): array {
        if ( ! in_array( $data['taxonomy'], Taxonomy::all(), true ) ) {
            throw new \InvalidArgumentException( 'Unknown taxonomy.' );
        }

        $slug = $this->unique_slug(
            $data['taxonomy'],
            ! empty( $data['slug'] ) ? $data['slug'] : sanitize_title( $data['name'] )
        );

        $term = $this->repository->insert(
            array(
                'taxonomy'    => $data['taxonomy'],
                'name'        => $data['name'],
                'slug'        => $slug,
                'parent_id'   => isset( $data['parent_id'] ) ? $data['parent_id'] : null,
                'description' => isset( $data['description'] ) ? $data['description'] : null,
                'meta'        => isset( $data['meta'] ) ? $data['meta'] : array(),
            )
        );

        $this->events->dispatch( 'term_created', array( 'term' => $term ) );

        return $term;
    }

    /**
     * Updates an existing term and broadcasts `term_updated`.
     *
     * @param int                                                                                      $id   Term id.
     * @param array{name?: string, slug?: string, parent_id?: int, description?: string, meta?: array} $data Already-sanitized partial update.
     * @return array|null Null if no term with this id exists.
     */
    public function update_term( $id, array $data ) {
        $term = $this->repository->find( $id );

        if ( ! $term ) {
            return null;
        }

        if ( isset( $data['slug'] ) && $data['slug'] !== $term['slug'] ) {
            $data['slug'] = $this->unique_slug( $term['taxonomy'], $data['slug'], $id );
        }

        $term['name']        = isset( $data['name'] ) ? $data['name'] : $term['name'];
        $term['slug']        = isset( $data['slug'] ) ? $data['slug'] : $term['slug'];
        $term['parent_id']   = array_key_exists( 'parent_id', $data ) ? $data['parent_id'] : $term['parent_id'];
        $term['description'] = array_key_exists( 'description', $data ) ? $data['description'] : $term['description'];
        $term['meta']        = isset( $data['meta'] ) ? $data['meta'] : $term['meta'];

        $term = $this->repository->update( $term );

        $this->events->dispatch( 'term_updated', array( 'term' => $term ) );

        return $term;
    }

    /**
     * Deletes a term and broadcasts `term_deleted`. Products that reference its slug in their meta keep it; it just no
     * longer matches a term.
     *
     * @param int $id Term id.
     * @return bool True if a term was found and deleted.
     */
    public function delete_term( $id ): bool {
        $term = $this->repository->find( $id );

        if ( ! $term ) {
            return false;
        }

        $deleted = $this->repository->delete( $id );

        if ( $deleted ) {
            $this->events->dispatch( 'term_deleted', array( 'term' => $term ) );
        }

        return $deleted;
    }

    /**
     * Counts products referencing a term.
     *
     * @param array $term The term to count products for.
     * @return int
     */
    public function count_products_for_term( array $term ): int {
        return $this->repository->count_products_for_term( $term );
    }

    /**
     * Appends `-2`/`-3`/etc to $slug until it's unique within $taxonomy.
     *
     * @param string   $taxonomy   One of Taxonomy's constants.
     * @param string   $slug       Candidate slug.
     * @param int|null $exclude_id Term id to exclude from the collision check (when updating that same term's own slug).
     * @return string
     */
    private function unique_slug( string $taxonomy, string $slug, $exclude_id = null ): string {
        $candidate = $slug;
        $suffix    = 2;

        while ( true ) {
            $existing = $this->repository->find_by_slug( $taxonomy, $candidate );

            if ( ! $existing || $existing['id'] === $exclude_id ) {
                return $candidate;
            }

            $candidate = $slug . '-' . $suffix;
            ++$suffix;
        }
    }
}
