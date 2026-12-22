import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { completeOnboarding, getOnboarding } from "@/api/onboarding";

export type GuideStep = "deposit" | "address" | "notifications" | "practice" | "signal" | "profit";

const COPY_KEY = "hyperapp_tour_address_copied";
const TOUR_EVENT = "hyperapp-tour";

export function tourAddressCopied() {
  try {
    return sessionStorage.getItem(COPY_KEY) === "1";
  } catch {
    return false;
  }
}

export function markTourAddressCopied() {
  try {
    sessionStorage.setItem(COPY_KEY, "1");
  } catch {
    // The tour can continue from the copy button even if storage is blocked.
  }
  window.dispatchEvent(new Event(TOUR_EVENT));
}

function clearTourAddressCopied() {
  try {
    sessionStorage.removeItem(COPY_KEY);
  } catch {
    // ignore
  }
}

export type NewUserGuideController = {
  visible: boolean;
  step: GuideStep;
  busy: boolean;
  error: string;
  demoCode: string;
  demoNetwork: string;
  demoSymbol: string;
  finish: () => Promise<void>;
  skip: () => Promise<void>;
};

export function useNewUserGuide(): NewUserGuideController {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["onboarding"], queryFn: getOnboarding, staleTime: 60_000 });
  const [addressCopied, setAddressCopied] = useState(tourAddressCopied);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const data = query.data;
  const visible = data?.status === "pending";
  const credited = Boolean(data?.demo.credited);

  useEffect(() => {
    const sync = () => setAddressCopied(tourAddressCopied());
    window.addEventListener(TOUR_EVENT, sync);
    return () => window.removeEventListener(TOUR_EVENT, sync);
  }, []);

  const step: GuideStep = useMemo(() => {
    if (credited) return "profit";
    if (location.pathname.startsWith("/asset/")) return "signal";
    if (location.pathname === "/notifications") return "practice";
    if (addressCopied) return "notifications";
    if (location.pathname === "/receive") return "address";
    return "deposit";
  }, [addressCopied, credited, location.pathname]);

  async function close(path?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await completeOnboarding();
      queryClient.setQueryData(["onboarding"], next);
      clearTourAddressCopied();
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
    demoNetwork: data?.demo.network ?? "bsc",
    demoSymbol: data?.demo.symbol ?? "BTCB",
    finish: () => close("/"),
    skip: () => close(),
  };
}

export function usePracticeOnboarding() {
  const query = useQuery({ queryKey: ["onboarding"], queryFn: getOnboarding, staleTime: 60_000 });
  const pending = query.data?.status === "pending";
  const credited = Boolean(query.data?.demo.credited);
  return {
    pending,
    credited,
    active: pending && !credited,
    demo: query.data?.demo,
  };
}
