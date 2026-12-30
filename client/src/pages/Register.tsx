import { useState, type FormEvent } from "react";
import { CircleAlert, Loader2, ShieldCheck } from "lucide-react";
import { authClient } from "../lib/auth-client";
import { registerSchema } from "../lib/schemas";

interface RegisterProps {
  onSwitchToLogin: () => void;
  onSuccess: () => void;
}

export function Register({ onSwitchToLogin, onSuccess }: RegisterProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa kembali data Anda.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (result.error) {
        setError(result.error.message ?? "Pendaftaran gagal.");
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
      <section className="auth-card" aria-label="Daftar akun Electronics Vault">
        <div className="auth-brand">
          <span className="brand-mark"><ShieldCheck size={20} /></span>
          <div>
            <strong>Electronics Vault</strong>
            <small>Brankas aset & garansi digital Anda</small>
          </div>
        </div>
        <h1>Buat akun baru</h1>
        <p className="auth-subtitle">
          Simpan struk pembelian dan pantau masa garansi semua perangkat Anda di satu tempat.
        </p>

        {error && (
          <div className="auth-error" role="alert">
            <CircleAlert size={15} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="register-name">Nama lengkap</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Nama Anda"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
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
            {isSubmitting ? "Mendaftarkan..." : "Daftar"}
          </button>
        </form>

        <p className="auth-switch">
          Sudah punya akun?{" "}
          <button className="text-link" type="button" onClick={onSwitchToLogin}>
            Masuk di sini
          </button>
        </p>
      </section>
    </div>
  );
}
