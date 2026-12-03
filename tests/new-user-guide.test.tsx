import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { brandConfig } from "../src/config/site";
import { I18nProvider } from "../src/i18n/I18nProvider";
import { NewUserGuide } from "../src/features/guide/NewUserGuide";
import type { OnboardingState } from "../src/api/onboarding";

function renderGuide(style: "anon" | "apple" | "binance", state: OnboardingState) {
  const previousStyle = brandConfig.style;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["onboarding"], state);
  try {
    brandConfig.style = style;
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <I18nProvider>
          <MemoryRouter>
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

test("each template renders its own new-user guide", () => {
  const anon = renderGuide("anon", pending);
  assert.match(anon, /anon-new-user-guide/);
  assert.match(anon, /Two steps to get started/);
  assert.doesNotMatch(anon, /apple-new-user-guide|binance-new-user-guide/);

  const apple = renderGuide("apple", pending);
  assert.match(apple, /apple-new-user-guide/);
  assert.match(apple, /data-on="true"/);

  const binance = renderGuide("binance", pending);
  assert.match(binance, /binance-new-user-guide/);
  assert.match(binance, /Show deposit/);
});

test("a credited practice signal shows the withdrawal lock, and a finished guide stays hidden", () => {
  const profit = renderGuide("anon", {
    ...pending,
    demo: { ...pending.demo, credited: true },
    withdraw_locked: true,
    withdraw_locked_amount: "5.000000",
  });
  assert.match(profit, /\+5 USDT/);
  assert.match(profit, /after your first USDT deposit is credited/);
  assert.doesNotMatch(profit, /Skip guide/);

  const done = renderGuide("anon", { ...pending, status: "completed" });
  assert.equal(done, "");
});
