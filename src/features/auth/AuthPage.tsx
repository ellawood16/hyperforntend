import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useT, useI18n } from "@/i18n/I18nProvider";
import { useAuth } from "@/state/AuthContext";
import { AuthLayout } from "./AuthLayout";
import { AuthShell } from "./AuthShell";
import { LoginForm } from "./steps/LoginForm";
import { RegisterForm, type RegisterFormValues } from "./steps/RegisterForm";
import { CodeStep } from "./steps/CodeStep";
import { ForgotPasswordRequestStep } from "./steps/ForgotPasswordRequestStep";
import { ForgotPasswordConfirmStep } from "./steps/ForgotPasswordConfirmStep";
import {
  login,
  register,
  confirmEmailVerification,
  requestEmailVerification,
  confirmLoginChallenge,
  requestPasswordReset,
  confirmPasswordReset,
  isLoginChallenge,
} from "@/api/auth";
import { ApiError } from "@/api/types";
import { clearInvite } from "@/features/referrals/inviteStorage";
import { RegistrationChoice } from "@/features/referrals/RegistrationChoice";

type Step =
  | { kind: "login"; email?: string }
  | { kind: "register" }
  | { kind: "verifyEmail"; email: string }
  | { kind: "registrationChoice"; email: string }
  | { kind: "loginChallenge"; email: string; challengeId: string }
  | { kind: "forgotRequest"; email: string }
  | { kind: "forgotConfirm"; email: string };

function fieldError(err: unknown, field: string): string | undefined {
  if (!(err instanceof ApiError) || !err.fieldErrors || typeof err.fieldErrors !== "object") return undefined;
  const value = (err.fieldErrors as Record<string, unknown>)[field];
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

export function AuthPage() {
  const t = useT();
  const { language } = useI18n();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const verificationLink = (() => {
    const hash = window.location.hash;
    if (!hash.startsWith("#verify-email?")) return undefined;
    const params = new URLSearchParams(hash.slice("#verify-email?".length));
    const email = params.get("email")?.trim();
    const code = params.get("code")?.replace(/\D/g, "").slice(0, 6) ?? "";
    return email ? { email, code } : undefined;
  })();
  const [step, setStep] = useState<Step>(
    verificationLink
      ? { kind: "verifyEmail", email: verificationLink.email }
      : { kind: "register" },
  );
  const [initialVerificationCode] = useState(verificationLink?.code ?? "");
  useEffect(() => {
    if (verificationLink) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [registerFieldErrors, setRegisterFieldErrors] = useState<Partial<Record<keyof RegisterFormValues, string>>>();
  const [resendLoading, setResendLoading] = useState(false);

  const goto = (next: Step) => {
    setError(undefined);
    setRegisterFieldErrors(undefined);
    setStep(next);
  };

  const errorMessage = (err: unknown) => (err instanceof ApiError ? err.message : t("common.somethingWrong"));

  const enterApp = async () => {
    await refreshUser();
    clearInvite();
    navigate("/", { replace: true });
  };

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setError(undefined);
    try {
      const result = await login(email, password, language);
      if (isLoginChallenge(result)) {
        goto({ kind: "loginChallenge", email, challengeId: result.challenge_id });
      } else {
        await enterApp();
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (values: RegisterFormValues) => {
    setLoading(true);
    setError(undefined);
    setRegisterFieldErrors(undefined);
    try {
      await register(
        {
          email: values.email,
          password: values.password,
          first_name: values.firstName,
          last_name: values.lastName,
          referrer_memo: values.inviteCode || undefined,
        },
        language,
      );
      clearInvite();
      goto({ kind: "registrationChoice", email: values.email });
    } catch (err) {
      const nextFieldErrors: Partial<Record<keyof RegisterFormValues, string>> = {
        firstName: fieldError(err, "first_name"),
        lastName: fieldError(err, "last_name"),
        email: fieldError(err, "email"),
        password: fieldError(err, "password"),
        inviteCode: fieldError(err, "referrer_memo"),
      };
      if (Object.values(nextFieldErrors).some(Boolean)) {
        setRegisterFieldErrors(nextFieldErrors);
        if (nextFieldErrors.inviteCode) clearInvite();
      } else if (err instanceof ApiError && err.fieldErrors && typeof err.fieldErrors === "object" && "referrer_memo" in err.fieldErrors) {
        clearInvite();
        setError(t("referral.inviteExpired"));
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (code: string) => {
    if (step.kind !== "verifyEmail") return;
    setLoading(true);
    setError(undefined);
    try {
      await confirmEmailVerification(step.email, code);
      goto({ kind: "login", email: step.email });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (step.kind !== "verifyEmail") return;
    setResendLoading(true);
    setError(undefined);
    try {
      await requestEmailVerification(step.email, language);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setResendLoading(false);
    }
  };

  const handleLoginChallenge = async (code: string) => {
    if (step.kind !== "loginChallenge") return;
    setLoading(true);
    setError(undefined);
    try {
      await confirmLoginChallenge(step.email, step.challengeId, code, language);
      await enterApp();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotRequest = async (email: string) => {
    setLoading(true);
    setError(undefined);
    try {
      await requestPasswordReset(email);
      goto({ kind: "forgotConfirm", email });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotConfirm = async (code: string, newPassword: string, confirmPassword: string) => {
    if (step.kind !== "forgotConfirm") return;
    setLoading(true);
    setError(undefined);
    try {
      await confirmPasswordReset(step.email, code, newPassword, confirmPassword);
      goto({ kind: "login", email: step.email });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const showTabs = step.kind === "login" || step.kind === "register";

  let panel: ReactNode;
  switch (step.kind) {
    case "login":
      panel = (
        <AuthLayout title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
          <LoginForm
            initialEmail={step.email}
            loading={loading}
            error={error}
            onSubmit={handleLogin}
            onForgotPassword={(email) => goto({ kind: "forgotRequest", email })}
          />
        </AuthLayout>
      );
      break;

    case "register":
      panel = (
        <AuthLayout title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
          <RegisterForm
            loading={loading}
            error={error}
            fieldErrors={registerFieldErrors}
            onSubmit={handleRegister}
          />
        </AuthLayout>
      );
      break;

    case "verifyEmail":
      panel = (
        <AuthLayout onBack={() => goto({ kind: "login", email: step.email })} title={t("auth.verifyEmailTitle")} subtitle={t("auth.verifyEmailSubtitle", { email: step.email })}>
          <CodeStep
            initialCode={initialVerificationCode}
            submitLabel={t("auth.verifyEmailButton")}
            loading={loading}
            error={error}
            resendLoading={resendLoading}
            onSubmit={handleVerifyEmail}
            onResend={handleResendVerification}
          />
        </AuthLayout>
      );
      break;

    case "registrationChoice":
      panel = <AuthLayout><RegistrationChoice onWeb={() => { void enterApp(); }} /></AuthLayout>;
      break;

    case "loginChallenge":
      panel = (
        <AuthLayout
          onBack={() => goto({ kind: "login", email: step.email })}
          title={t("auth.challengeTitle")}
          subtitle={t("auth.challengeSubtitle", { email: step.email })}
        >
          <CodeStep loading={loading} error={error} onSubmit={handleLoginChallenge} />
        </AuthLayout>
      );
      break;

    case "forgotRequest":
      panel = (
        <AuthLayout
          onBack={() => goto({ kind: "login", email: step.email })}
          title={t("auth.forgotTitle")}
          subtitle={t("auth.forgotSubtitle")}
        >
          <ForgotPasswordRequestStep initialEmail={step.email} loading={loading} error={error} onSubmit={handleForgotRequest} />
        </AuthLayout>
      );
      break;

    case "forgotConfirm":
      panel = (
        <AuthLayout onBack={() => goto({ kind: "forgotRequest", email: step.email })} title={t("auth.forgotTitle")}>
          <ForgotPasswordConfirmStep loading={loading} error={error} onSubmit={handleForgotConfirm} />
        </AuthLayout>
      );
      break;
  }

  return (
    <AuthShell>
      {showTabs && (
        <div className="auth-tabs" role="tablist" aria-label={t("auth.accountTabs")}>
          <button
            type="button"
            role="tab"
            aria-selected={step.kind === "login"}
            onClick={() => goto({ kind: "login", email: step.kind === "login" ? step.email : undefined })}
          >
            {t("auth.login")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step.kind === "register"}
            onClick={() => goto({ kind: "register" })}
          >
            {t("auth.createAccount")}
          </button>
        </div>
      )}
      {panel}
    </AuthShell>
  );
}
