import { useState } from "react";
import { useT } from "@/i18n/I18nProvider";
import { Button } from "@/components/shared/Button";
import { TextField } from "@/components/shared/TextField";
import { pendingInvite } from "@/features/referrals/inviteStorage";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RegisterFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  inviteCode: string;
};

export function RegisterForm({
  loading,
  error,
  fieldErrors,
  onSubmit,
}: {
  loading: boolean;
  error?: string;
  fieldErrors?: Partial<Record<keyof RegisterFormValues, string>>;
  onSubmit: (values: RegisterFormValues) => void;
}) {
  const t = useT();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(() => pendingInvite() ?? "");
  const [localErrors, setLocalErrors] = useState<Partial<Record<keyof RegisterFormValues, string>>>({});

  const errors = { ...localErrors, ...fieldErrors };

  return (
    <form
      className="auth-form"
      onSubmit={(e) => {
        e.preventDefault();
        const values: RegisterFormValues = {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim().toLowerCase(),
          password,
          inviteCode: inviteCode.trim(),
        };
        const nextErrors: Partial<Record<keyof RegisterFormValues, string>> = {};
        if (!values.firstName) nextErrors.firstName = t("auth.firstNameRequired");
        if (!values.lastName) nextErrors.lastName = t("auth.lastNameRequired");
        if (!EMAIL_RE.test(values.email)) nextErrors.email = t("auth.emailInvalid");
        if (values.password.length < 8) nextErrors.password = t("auth.passwordHint");
        setLocalErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;
        onSubmit(values);
      }}
    >
      <div className="auth-name-row">
        <TextField
          label={t("auth.firstNameLabel")}
          name="given-name"
          autoComplete="given-name"
          autoFocus
          placeholder={t("auth.firstNamePlaceholder")}
          value={firstName}
          error={errors.firstName}
          onChange={(e) => {
            setFirstName(e.target.value);
            setLocalErrors((current) => ({ ...current, firstName: undefined }));
          }}
        />
        <TextField
          label={t("auth.lastNameLabel")}
          name="family-name"
          autoComplete="family-name"
          placeholder={t("auth.lastNamePlaceholder")}
          value={lastName}
          error={errors.lastName}
          onChange={(e) => {
            setLastName(e.target.value);
            setLocalErrors((current) => ({ ...current, lastName: undefined }));
          }}
        />
      </div>
      <TextField
        label={t("auth.emailLabel")}
        type="email"
        name="email"
        autoComplete="email"
        placeholder={t("auth.emailPlaceholder")}
        value={email}
        error={errors.email}
        onChange={(e) => {
          setEmail(e.target.value);
          setLocalErrors((current) => ({ ...current, email: undefined }));
        }}
      />
      <TextField
        label={t("auth.passwordLabel")}
        type="password"
        name="new-password"
        autoComplete="new-password"
        placeholder={t("auth.passwordPlaceholder")}
        value={password}
        error={errors.password}
        onChange={(e) => {
          setPassword(e.target.value);
          setLocalErrors((current) => ({ ...current, password: undefined }));
        }}
      />
      {!errors.password && <p className="auth-hint">{t("auth.passwordHint")}</p>}
      <TextField
        label={t("auth.inviteCodeLabel")}
        name="invite-code"
        autoComplete="off"
        placeholder={t("auth.inviteCodePlaceholder")}
        value={inviteCode}
        error={errors.inviteCode}
        onChange={(e) => setInviteCode(e.target.value)}
      />
      <p className="auth-hint">{t("auth.inviteCodeOptional")}</p>
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <Button type="submit" loading={loading} fullWidth>
        {t("auth.createAccount")}
      </Button>
    </form>
  );
}
