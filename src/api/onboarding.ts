import { http } from "@/lib/http";

export type OnboardingState = {
  status: "pending" | "completed";
  demo: {
    code: string;
    network: string;
    symbol: string;
    direction: "buy" | "sell";
    profit: string;
    credited: boolean;
  };
  withdraw_locked: boolean;
  withdraw_locked_amount: string;
};

export function getOnboarding() {
  return http.get<OnboardingState>("/api/auth/onboarding/");
}

export function implementDemoSignal() {
  return http.post<OnboardingState>("/api/auth/onboarding/demo-signal/");
}

export function completeOnboarding() {
  return http.post<OnboardingState>("/api/auth/onboarding/complete/");
}
