import { AdminFooter } from "@/components/AdminFooter";
import { AdminHeader } from "@/components/AdminHeader";
import { isAdmin } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const signedIn = await isAdmin();

  return (
    <div className="admin-app">
      <AdminHeader signedIn={signedIn} />
      {children}
      <AdminFooter />
    </div>
  );
}
