import { useState } from "react";
import { useT } from "@/i18n/I18nProvider";
import { Button } from "@/components/shared/Button";
import { TextField } from "@/components/shared/TextField";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({
  initialEmail = "",
  loading,
  error,
  onSubmit,
  onForgotPassword,
}: {
  initialEmail?: string;
  loading: boolean;
  error?: string;
  onSubmit: (email: string, password: string) => void;
  onForgotPassword: (email: string) => void;
}) {
  const t = useT();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string>();

  return (
    <form
      className="auth-form"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = email.trim().toLowerCase();
        if (!EMAIL_RE.test(trimmed)) {
          setEmailError(t("auth.emailInvalid"));
          return;
        }
        setEmailError(undefined);
        onSubmit(trimmed, password);
      }}
    >
      <TextField
        label={t("auth.emailLabel")}
        type="email"
        name="email"
        autoComplete="email"
        autoFocus
        placeholder={t("auth.emailPlaceholder")}
        value={email}
        error={emailError}
        onChange={(e) => {
          setEmail(e.target.value);
          setEmailError(undefined);
        }}
      />
      <TextField
        label={t("auth.passwordLabel")}
        type="password"
        name="password"
        autoComplete="current-password"
        placeholder={t("auth.passwordPlaceholder")}
        value={password}
        error={error}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button
        type="button"
        onClick={() => onForgotPassword(email.trim().toLowerCase())}
        className="auth-text-button"
      >
        {t("auth.forgotPassword")}
      </button>
      <Button type="submit" loading={loading} fullWidth disabled={!password}>
        {t("auth.login")}
      </Button>
    </form>
  );
}
