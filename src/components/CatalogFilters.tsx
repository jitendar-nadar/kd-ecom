import Link from "next/link";
import {
  catalogSorts,
  hasActiveFilters,
  priceFilters,
  type CatalogQuery,
} from "@/lib/catalog";

export function CatalogFilters({
  query,
  brands,
  resultCount,
  totalCount,
}: {
  query: CatalogQuery;
  brands: string[];
  resultCount: number;
  totalCount: number;
}) {
  return (
    <div className="listing-panel">
      <form
        key={`${query.q}|${query.category}|${query.brand}|${query.price}|${query.sort}`}
        className="listing-filters"
        action="/"
        method="get"
      >
        {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
        {query.category ? <input type="hidden" name="category" value={query.category} /> : null}

        <label>
          Brand
          <select name="brand" defaultValue={query.brand}>
            <option value="">All brands</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </label>

        <label>
          Price
          <select name="price" defaultValue={query.price}>
            {priceFilters.map((item) => (
              <option key={item.value || "any"} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Sort
          <select name="sort" defaultValue={query.sort}>
            {catalogSorts.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <button className="btn" type="submit">
          Apply filters
        </button>
        {hasActiveFilters(query) ? (
          <Link className="btn ghost" href="/">
            Clear
          </Link>
        ) : null}
      </form>

      <div className="listing-meta">
        <p>
          Showing {resultCount} of {totalCount}{" "}
          {totalCount === 1 ? "product" : "products"}
          {query.q ? ` for “${query.q}”` : ""}
        </p>
        {hasActiveFilters(query) ? (
          <div className="filter-chips">
            {query.q ? <span>Search: {query.q}</span> : null}
            {query.category ? <span>{query.category}</span> : null}
            {query.brand ? <span>{query.brand}</span> : null}
            {query.price ? (
              <span>{priceFilters.find((item) => item.value === query.price)?.label}</span>
            ) : null}
            {query.sort !== "newest" ? (
              <span>{catalogSorts.find((item) => item.value === query.sort)?.label}</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
