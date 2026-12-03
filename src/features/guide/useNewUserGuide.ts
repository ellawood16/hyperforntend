import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { completeOnboarding, getOnboarding, implementDemoSignal } from "@/api/onboarding";

export type GuideStep = "welcome" | "deposit" | "signal" | "profit";

export type NewUserGuideController = {
  visible: boolean;
  step: GuideStep;
  busy: boolean;
  error: string;
  demoCode: string;
  showDeposit: () => void;
  showSignal: () => void;
  implement: () => Promise<void>;
  finish: () => Promise<void>;
  skip: () => Promise<void>;
};

export function useNewUserGuide(): NewUserGuideController {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["onboarding"], queryFn: getOnboarding, staleTime: 60_000 });
  const [localStep, setLocalStep] = useState<GuideStep>("welcome");
  const [credited, setCredited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const data = query.data;
  const visible = data?.status === "pending";
  const step: GuideStep = data?.demo.credited || credited ? "profit" : localStep;

  async function implement() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await implementDemoSignal();
      queryClient.setQueryData(["onboarding"], next);
      setCredited(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["wallet"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    } catch {
      setError("tour.error");
    } finally {
      setBusy(false);
    }
  }

  async function close(path?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await completeOnboarding();
      queryClient.setQueryData(["onboarding"], next);
      if (path) navigate(path);
    } catch {
      setError("tour.error");
    } finally {
      setBusy(false);
    }
  }

  return {
    visible,
    step,
    busy,
    error,
    demoCode: data?.demo.code ?? "DEM-SIG-USD",
    showDeposit: () => { setLocalStep("deposit"); navigate("/receive?network=bsc&symbol=USDT"); },
    showSignal: () => { setLocalStep("signal"); navigate(`/asset/${data?.demo.network ?? "bsc"}/${data?.demo.symbol ?? "BTCB"}`); },
    implement,
    finish: () => close("/"),
    skip: () => close(),
  };
}
