import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { ProductForm } from "@/components/ProductForm";
import { isAdmin } from "@/lib/auth";
import { getProduct } from "@/lib/products";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  return (
    <PageTransition>
      <main className="shell">
        <p className="breadcrumb">
          <Link href="/admin" transitionTypes={["nav-back"]}>
            Products
          </Link>
          {" / "}
          Edit {product.brand} {product.name}
        </p>
        <div className="admin-form-layout">
          <div className="panel">
            <p className="kicker">Catalog</p>
            <h1>
              Edit {product.brand} {product.name}
            </h1>
            <p className="lede">Update stock, shades, photograph, price, or shop visibility.</p>
            <ProductForm product={product} />
          </div>
          <aside className="admin-help">
            <h2>Listing status</h2>
            <ul>
              <li>
                This product is currently{" "}
                {product.listed ? "listed for customers" : "hidden from the shop"}.
              </li>
              <li>
                Stock is {product.stock}. The shop shows{" "}
                {product.stock <= 0 ? "Sold out" : product.stock <= 3 ? `Only ${product.stock} left` : "In stock"}.
              </li>
              <li>
                {product.shades.length > 0
                  ? `${product.shades.length} ${product.shades.length === 1 ? "shade is" : "shades are"} listed for customers to choose.`
                  : "No shades are listed. Add makeup variants if customers need to choose one."}
              </li>
              <li>Saving returns you to the product list.</li>
              <li>Use Back to products to leave without changing anything.</li>
            </ul>
          </aside>
        </div>
      </main>
    </PageTransition>
  );
}
