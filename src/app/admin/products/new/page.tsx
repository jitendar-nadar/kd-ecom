import Link from "next/link";
import { redirect } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { ProductForm } from "@/components/ProductForm";
import { isAdmin } from "@/lib/auth";

export default async function NewProductPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  return (
    <PageTransition>
      <main className="shell">
        <p className="breadcrumb">
          <Link href="/admin" transitionTypes={["nav-back"]}>
            Products
          </Link>
          {" / "}
          Add product
        </p>
        <div className="admin-form-layout">
          <div className="panel">
            <p className="kicker">Catalog</p>
            <h1>Add a product</h1>
            <p className="lede">
              Save the beauty product, then list it so customers can WhatsApp or call to buy.
            </p>
            <ProductForm />
          </div>
          <aside className="admin-help">
            <h2>Before you save</h2>
            <ul>
              <li>Listed products appear in the customer shop.</li>
              <li>Customers order on WhatsApp or by calling the shop.</li>
              <li>Add a clear photograph so the listing looks complete.</li>
              <li>Use Back to products if you want to leave without saving.</li>
            </ul>
          </aside>
        </div>
      </main>
    </PageTransition>
  );
}
