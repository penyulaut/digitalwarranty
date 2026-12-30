import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldCheck } from "lucide-react";
import "./App.css";
import { authClient } from "./lib/auth-client";
import { Dashboard } from "./pages/Dashboard";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";

type AuthMode = "login" | "register";

export default function App() {
  const queryClient = useQueryClient();
  const { data: session, isPending, refetch } = authClient.useSession();
  const [authMode, setAuthMode] = useState<AuthMode>("login");

  async function handleAuthSuccess() {
    await queryClient.invalidateQueries();
    await refetch();
  }

  async function handleSignOut() {
    await authClient.signOut();
    queryClient.clear();
    await refetch();
    setAuthMode("login");
  }

  if (isPending) {
    return (
      <div className="auth-shell">
        <div className="auth-loading" role="status" aria-live="polite">
          <span className="brand-mark"><ShieldCheck size={20} /></span>
          <Loader2 size={18} className="spin" />
          <span>Memeriksa sesi Anda...</span>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    if (authMode === "register") {
      return (
        <Register
          onSwitchToLogin={() => setAuthMode("login")}
          onSuccess={handleAuthSuccess}
        />
      );
    }
    return (
      <Login
        onSwitchToRegister={() => setAuthMode("register")}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  return <Dashboard user={session.user} onSignOut={handleSignOut} />;
}
