import { LoginForm } from "@/components/LoginForm";
import { PageTransition } from "@/components/PageTransition";

export default function AdminLoginPage() {
  return (
    <PageTransition>
      <main className="shell">
        <div className="panel narrow admin-login">
          <p className="kicker">Admin</p>
          <h1>Sign in to manage products</h1>
          <p className="lede">Use the shop password to list beauty products for customers.</p>
          <LoginForm />
        </div>
      </main>
    </PageTransition>
  );
}
