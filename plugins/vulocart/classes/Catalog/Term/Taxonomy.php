<?php
/**
 * Taxonomy class file.
 *
 * @package VuloCart
 */

namespace VuloCart\Catalog\Term;

defined( 'ABSPATH' ) || exit;

/**
 * VuloCart Taxonomy class.
 *
 * Categories, brands, collections and tags share one table (`vulocart_terms`, told apart by its `taxonomy` column) and
 * one term shape (TermService's own docblock), as WordPress's own taxonomies share `wp_terms`: each is a named group a
 * product belongs to. Only categories have a parent (`parent_id`) and only brands a logo (`meta['logo']`). Attributes
 * are not a taxonomy: their values are records of their own, plain arrays built by Catalog\Attribute\AttributeService.
 *
 * @since 1.0.0
 */
class Taxonomy {

    /**
     * A hierarchical grouping (supports `Term::$parent_id`).
     *
     * @var string
     */
    const CATEGORY = 'category';

    /**
     * The manufacturer/brand a physical or digital product comes from.
     *
     * @var string
     */
    const BRAND = 'brand';

    /**
     * A manually-curated group of products (e.g. "Summer Sale",
     * "Staff Picks") - flat, not hierarchical.
     *
     * @var string
     */
    const COLLECTION = 'collection';

    /**
     * A free-form label a product can carry ("clearance", "eco-friendly"), not hierarchical. Tags used to be free text
     * in `meta.tags`; an old tag that matches no term stays as it is, like the slug of a deleted term.
     *
     * @var string
     */
    const TAG = 'tag';

    /**
     * Every known taxonomy.
     *
     * @return string[]
     */
    public static function all(): array {
        return array(
            self::CATEGORY,
            self::BRAND,
            self::COLLECTION,
            self::TAG,
        );
    }
}
