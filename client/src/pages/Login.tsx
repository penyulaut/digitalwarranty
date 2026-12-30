import { useState, type FormEvent } from "react";
import { CircleAlert, Loader2, ShieldCheck } from "lucide-react";
import { authClient } from "../lib/auth-client";
import { loginSchema } from "../lib/schemas";

interface LoginProps {
  onSwitchToRegister: () => void;
  onSuccess: () => void;
}

export function Login({ onSwitchToRegister, onSuccess }: LoginProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa kembali data Anda.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (result.error) {
        setError(result.error.message ?? "Email atau password salah.");
        return;
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal terhubung ke server.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-card" aria-label="Masuk ke Electronics Vault">
        <div className="auth-brand">
          <span className="brand-mark"><ShieldCheck size={20} /></span>
          <div>
            <strong>Electronics Vault</strong>
            <small>Brankas aset & garansi digital Anda</small>
          </div>
        </div>
        <h1>Selamat datang kembali</h1>
        <p className="auth-subtitle">
          Masuk untuk mengelola aset, struk pembelian, dan pengingat garansi Anda.
        </p>

        {error && (
          <div className="auth-error" role="alert">
            <CircleAlert size={15} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Minimal 8 karakter"
              minLength={8}
              required
            />
          </div>
          <button
            className="button button-primary auth-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 size={15} className="spin" />}
            {isSubmitting ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="auth-switch">
          Belum punya akun?{" "}
          <button className="text-link" type="button" onClick={onSwitchToRegister}>
            Daftar sekarang
          </button>
        </p>
      </section>
    </div>
  );
}
