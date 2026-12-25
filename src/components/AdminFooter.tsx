import Link from "next/link";
import { shop } from "@/lib/shop";

export function AdminFooter() {
  return (
    <footer className="admin-footer">
      <div className="admin-footer-inner">
        <p>
          {shop.name} store admin · {shop.place}
        </p>
        <Link href="/">View customer shop</Link>
      </div>
    </footer>
  );
}
