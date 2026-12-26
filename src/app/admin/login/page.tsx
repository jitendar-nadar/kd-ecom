import { LoginForm } from "@/components/LoginForm";
import { PageTransition } from "@/components/PageTransition";

export default function AdminLoginPage() {
  return (
    <PageTransition>
      <main className="shell">
        <div className="panel narrow admin-login">
          <p className="kicker">Admin</p>
          <h1>Sign in to manage the shop</h1>
          <p className="lede">Use the shop password to manage products and saved orders.</p>
          <LoginForm />
        </div>
      </main>
    </PageTransition>
  );
}
