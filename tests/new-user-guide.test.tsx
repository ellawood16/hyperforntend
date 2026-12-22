import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { brandConfig } from "../src/config/site";
import { I18nProvider } from "../src/i18n/I18nProvider";
import { NewUserGuide } from "../src/features/guide/NewUserGuide";
import type { OnboardingState } from "../src/api/onboarding";

function renderGuide(style: "anon" | "apple" | "binance", state: OnboardingState, path = "/") {
  const previousStyle = brandConfig.style;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["onboarding"], state);
  try {
    brandConfig.style = style;
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <I18nProvider>
          <MemoryRouter initialEntries={[path]}>
            <NewUserGuide />
          </MemoryRouter>
        </I18nProvider>
      </QueryClientProvider>,
    );
  } finally {
    brandConfig.style = previousStyle;
    client.clear();
  }
}

const pending: OnboardingState = {
  status: "pending",
  demo: { code: "DEM-SIG-USD", network: "bsc", symbol: "BTCB", direction: "buy", profit: "5.000000", credited: false },
  withdraw_locked: false,
  withdraw_locked_amount: "0.000000",
};

test("each template renders its own coach-mark guide on the deposit button", () => {
  const anon = renderGuide("anon", pending);
  assert.match(anon, /guide-coach--anon/);
  assert.match(anon, /Fund your account/);
  assert.match(anon, /Press this button to open your deposit address/);
  assert.doesNotMatch(anon, /Show deposit|guide-coach--apple|guide-coach--binance/);

  const apple = renderGuide("apple", pending);
  assert.match(apple, /guide-coach--apple/);
  assert.match(apple, /Skip guide/);

  const binance = renderGuide("binance", pending);
  assert.match(binance, /guide-coach--binance/);
  assert.match(binance, /100 dollars/);
});

test("the notifications hint tells the user to press the real button, and a finished guide stays hidden", () => {
  const practice = renderGuide("apple", pending, "/notifications");
  assert.match(practice, /A practice signal arrived/);
  assert.match(practice, /Press Implement/);
  assert.match(practice, /DEM-SIG-USD/);
  assert.doesNotMatch(practice, /Show the signal/);

  const profit = renderGuide("anon", {
    ...pending,
    demo: { ...pending.demo, credited: true },
    withdraw_locked: true,
    withdraw_locked_amount: "5.000000",
  });
  assert.match(profit, /\+5 USDT/);
  assert.match(profit, /after your first USDT deposit is credited/);
  assert.match(profit, /Skip guide/);

  const done = renderGuide("anon", { ...pending, status: "completed" });
  assert.equal(done, "");
});
