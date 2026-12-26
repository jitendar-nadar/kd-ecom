import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteProductButton } from "@/components/DeleteProductButton";
import { PageTransition } from "@/components/PageTransition";
import { toggleListedAction } from "@/lib/actions";
import { isAdmin } from "@/lib/auth";
import { readProducts, stockLabel } from "@/lib/products";
import { brandInitials, categories, categoryClass, formatPrice } from "@/lib/shop";

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    status?: string | string[];
  }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");

  const params = await searchParams;
  const q = firstValue(params.q).trim();
  const category = firstValue(params.category).trim();
  const status = firstValue(params.status).trim();
  const products = await readProducts();
  const listedCount = products.filter((product) => product.listed).length;
  const hiddenCount = products.length - listedCount;
  const soldOutCount = products.filter((product) => product.stock <= 0).length;
  const visible = products.filter((product) => {
    if (category && product.category !== category) return false;
    if (status === "listed" && !product.listed) return false;
    if (status === "hidden" && product.listed) return false;
    if (status === "soldout" && product.stock > 0) return false;
    if (!q) return true;
    const haystack = `${product.brand} ${product.name} ${product.category} ${product.size}`.toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((term) => haystack.includes(term));
  });

  return (
    <PageTransition>
      <main className="shell">
        <div className="admin-head">
          <div>
            <p className="kicker">Catalog</p>
            <h1>Products</h1>
            <p className="lede">
              Manage branded beauty products, stock, shades, prices, photographs, and shop visibility.
            </p>
          </div>
          <div className="admin-actions">
            <Link className="btn" href="/admin/products/new" transitionTypes={["nav-forward"]}>
              Add product
            </Link>
          </div>
        </div>

        <div className="admin-stats">
          <article>
            <p>Total products</p>
            <strong>{products.length}</strong>
          </article>
          <article>
            <p>Listed in shop</p>
            <strong>{listedCount}</strong>
          </article>
          <article>
            <p>Hidden</p>
            <strong>{hiddenCount}</strong>
          </article>
          <article>
            <p>Sold out</p>
            <strong>{soldOutCount}</strong>
          </article>
        </div>

        <form className="listing-filters admin-filters" action="/admin" method="get">
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Brand or product name"
            />
          </label>
          <label>
            Category
            <select name="category" defaultValue={category}>
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Listing
            <select name="status" defaultValue={status}>
              <option value="">All products</option>
              <option value="listed">Listed</option>
              <option value="hidden">Hidden</option>
              <option value="soldout">Sold out</option>
            </select>
          </label>
          <button className="btn" type="submit">
            Filter listing
          </button>
          {q || category || status ? (
            <Link className="btn ghost" href="/admin">
              Clear
            </Link>
          ) : null}
        </form>

        <p className="listing-count">
          Showing {visible.length} of {products.length}{" "}
          {products.length === 1 ? "product" : "products"}
        </p>

        {products.length === 0 ? (
          <div className="empty">
            <h3>No products yet.</h3>
            <p>Add the first product to show it in the customer shop.</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            <h3>No products match these filters.</h3>
            <p>Try another search, category, or listing status.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="admin-product-cell">
                        <div className="admin-thumb">
                          {product.image ? (
                            <Image src={product.image} alt="" fill sizes="56px" />
                          ) : (
                            <span className={categoryClass(product.category)}>
                              {brandInitials(product.brand)}
                            </span>
                          )}
                        </div>
                        <div>
                          <strong>
                            {product.brand} {product.name}
                          </strong>
                          <p>
                            {product.size || "Size not set"}
                            {product.shades.length > 0
                              ? ` · ${product.shades.length} ${product.shades.length === 1 ? "shade" : "shades"}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Category">{product.category}</td>
                    <td data-label="Price">{formatPrice(product.price)}</td>
                    <td data-label="Stock">
                      {product.stock} · {stockLabel(product)}
                    </td>
                    <td data-label="Status">
                      <span className={product.listed ? "status-pill live" : "status-pill"}>
                        {product.listed ? "Listed" : "Hidden"}
                      </span>
                      {product.stock <= 0 ? (
                        <span className="status-pill out">Sold out</span>
                      ) : null}
                    </td>
                    <td data-label="Actions">
                      <div className="admin-item-actions">
                        <Link
                          className="admin-action"
                          href={`/admin/products/${product.id}`}
                          transitionTypes={["nav-forward"]}
                        >
                          Edit
                        </Link>
                        <form action={toggleListedAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button className="admin-action" type="submit">
                            {product.listed ? "Hide" : "List"}
                          </button>
                        </form>
                        <DeleteProductButton id={product.id} name={product.name} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </PageTransition>
  );
}
