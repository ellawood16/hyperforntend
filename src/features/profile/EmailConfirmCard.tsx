import { useState } from "react";
import { confirmEmailVerification, requestEmailVerification, type UserProfile } from "@/api/auth";
import { ApiError } from "@/api/types";
import { Button } from "@/components/shared/Button";
import { TextField } from "@/components/shared/TextField";
import { useI18n, useT } from "@/i18n/I18nProvider";

export function EmailConfirmCard({ user, onRefresh }: { user: UserProfile; onRefresh: () => Promise<void> }) {
  const t = useT();
  const { language } = useI18n();
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);

  const requestCode = async () => {
    setLoading(true);
    setError(undefined);
    try {
      await requestEmailVerification(user.email, language);
      setCodeSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("profile.confirmEmailError"));
    } finally {
      setLoading(false);
    }
  };

  const confirmCode = async () => {
    setLoading(true);
    setError(undefined);
    try {
      await confirmEmailVerification(user.email, code);
      await onRefresh();
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("profile.confirmEmailError"));
    } finally {
      setLoading(false);
    }
  };

  if (user.email_verified || done) {
    return (
      <div className="space-y-1">
        <p className="text-label text-app-secondary">{t("profile.emailVerification")}</p>
        <p className="break-all text-body-lg text-app-primary">{user.email}</p>
        <p className="text-body text-app-secondary">{t("profile.verified")}</p>
        {done && <p role="status" className="text-body text-app-success">{t("profile.confirmEmailSuccess")}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-label text-app-secondary">{t("profile.emailVerification")}</p>
        <p className="break-all text-body-lg text-app-primary">{user.email}</p>
        <p className="text-body text-app-danger">{t("profile.notVerified")}</p>
        <p className="text-body text-app-secondary">{t("profile.confirmEmailHint")}</p>
      </div>
      {!codeSent ? (
        <Button type="button" loading={loading} onClick={() => { void requestCode(); }}>{t("profile.confirmEmail")}</Button>
      ) : (
        <form
          className="space-y-3"
          onSubmit={event => {
            event.preventDefault();
            if (code.length === 6) void confirmCode();
          }}
        >
          <p className="text-body text-app-secondary">{t("profile.confirmEmailSent", { email: user.email })}</p>
          <TextField
            id="profile-email-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            label={t("auth.codeLabel")}
            value={code}
            onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={loading} disabled={code.length !== 6}>{t("auth.verifyEmailButton")}</Button>
            <Button type="button" variant="secondary" loading={loading} onClick={() => { void requestCode(); }}>{t("auth.resendCode")}</Button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-body text-app-danger">{error}</p>}
    </div>
  );
}
