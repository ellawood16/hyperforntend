import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { clearInvite, pendingInvite, rememberInvite } from "../src/features/referrals/inviteStorage";
import { facebookShareUrl, referralSharePayload, telegramShareUrl } from "../src/features/referrals/shareLinks";
import { tripleModelFillCount } from "../src/features/referrals/tripleModel";
import { AppleTripleModel } from "../src/features/referrals/templates/AppleTripleModel";
import { I18nProvider } from "../src/i18n/I18nProvider";
import { AuthProvider } from "../src/state/AuthContext";
import type { TripleModelProgress } from "../src/api/referrals";

test("invite attribution keeps the first valid code for 30 days and can be cleared", () => {
  const originalStorage = globalThis.localStorage;
  const originalNow = Date.now;
  const items = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
    removeItem: (key: string) => { items.delete(key); },
  } as Storage;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    assert.equal(rememberInvite("AAAAAAAAAA"), "AAAAAAAAAA");
    assert.equal(rememberInvite("BBBBBBBBBB"), "AAAAAAAAAA");
    assert.equal(pendingInvite(), "AAAAAAAAAA");
    now += 31 * 24 * 60 * 60 * 1000;
    assert.equal(pendingInvite(), null);
    assert.equal(rememberInvite("12345678-1234-1234-1234-123456789abc"), "12345678-1234-1234-1234-123456789abc");
    clearInvite();
    assert.equal(pendingInvite(), null);
    globalThis.localStorage = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("blocked"); },
      removeItem: () => { throw new Error("blocked"); },
    } as unknown as Storage;
    assert.equal(rememberInvite("CCCCCCCCCC"), "CCCCCCCCCC");
    assert.equal(pendingInvite(), "CCCCCCCCCC");
  } finally {
    Date.now = originalNow;
    globalThis.localStorage = originalStorage;
  }
});

test("Facebook and Telegram shares include the invite text with the link", () => {
  const link = "https://www.livacoin.com/r/ABC123";
  const text = "Join me on LIVA. Sign up with my invite link and start earning.";
  const facebook = new URL(facebookShareUrl(link, text));
  const telegram = new URL(telegramShareUrl(link, text));
  assert.equal(facebook.searchParams.get("u"), link);
  assert.equal(facebook.searchParams.get("quote"), text);
  assert.equal(telegram.searchParams.get("url"), link);
  assert.equal(telegram.searchParams.get("text"), text);
  assert.equal(referralSharePayload(text, link), `${text}\n${link}`);
});

test("triple model fill count includes the user, three directs, and nine second-level cycles", () => {
  const progress: TripleModelProgress = {
    started: true,
    started_at: "2026-12-21T00:00:00Z",
    completed: false,
    completed_at: null,
    gold_rank: false,
    capital_required: "100",
    capital_usdt: "100",
    self_qualified: true,
    directs_qualified: 1,
    branches_complete: 0,
    objectives_met: false,
    directs: [
      { name: "A", qualified: true, capital_usdt: "100", second_level_qualified: 2, second_level: [true, true, false], branch_complete: false },
      { name: "", qualified: false, capital_usdt: "0", second_level_qualified: 0, second_level: [false, false, false], branch_complete: false },
      { name: "", qualified: false, capital_usdt: "0", second_level_qualified: 0, second_level: [false, false, false], branch_complete: false },
    ],
  };
  assert.deepEqual(tripleModelFillCount(progress), { filled: 4, total: 13 });
});

test("Apple triple model section renders cycles, progress, and the Start button", () => {
  const progress: TripleModelProgress = {
    started: false,
    started_at: null,
    completed: false,
    completed_at: null,
    gold_rank: false,
    capital_required: "100",
    capital_usdt: "40",
    self_qualified: false,
    directs_qualified: 1,
    branches_complete: 0,
    objectives_met: false,
    directs: [
      { name: "Amina", qualified: true, capital_usdt: "120", second_level_qualified: 2, second_level: [true, true, false], branch_complete: false },
      { name: "Omar", qualified: false, capital_usdt: "20", second_level_qualified: 0, second_level: [false, false, false], branch_complete: false },
      { name: "", qualified: false, capital_usdt: "0", second_level_qualified: 0, second_level: [false, false, false], branch_complete: false },
    ],
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["triple-model"], progress);
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(MemoryRouter, null,
        createElement(I18nProvider, null,
          createElement(AuthProvider, null, createElement(AppleTripleModel))))),
  );
  assert.match(html, /Complete the triple model/);
  assert.match(html, /apple-triple-start/);
  assert.match(html, />Start</);
  assert.match(html, /Amina/);
  assert.match(html, /Omar/);
  assert.match(html, /apple-triple-arrows/);
  assert.match(html, /lucide-user-round/);
  assert.match(html, /is-filled/);
  assert.match(html, /is-empty/);
  assert.match(html, /3 of 13 cycles filled/);
});

test("completed Apple triple model fills every profile cycle", () => {
  const progress: TripleModelProgress = {
    started: true,
    started_at: "2026-12-21T00:00:00Z",
    completed: true,
    completed_at: "2026-12-21T00:00:00Z",
    gold_rank: true,
    capital_required: "100",
    capital_usdt: "100",
    self_qualified: true,
    directs_qualified: 3,
    branches_complete: 3,
    objectives_met: true,
    directs: [
      { name: "Lina Hassan", qualified: true, capital_usdt: "100", second_level_qualified: 3, second_level: [true, true, true], branch_complete: true },
      { name: "Omar Saleh", qualified: true, capital_usdt: "100", second_level_qualified: 3, second_level: [true, true, true], branch_complete: true },
      { name: "Maya Nasser", qualified: true, capital_usdt: "100", second_level_qualified: 3, second_level: [true, true, true], branch_complete: true },
    ],
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["triple-model"], progress);
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(MemoryRouter, null,
        createElement(I18nProvider, null,
          createElement(AuthProvider, null, createElement(AppleTripleModel))))),
  );
  assert.equal([...html.matchAll(/apple-triple-node [^"]*is-filled/g)].length, 13);
  assert.match(html, /13 of 13 cycles filled/);
  assert.match(html, /Gold rank unlocked/);
  assert.doesNotMatch(html, /apple-triple-start/);
});
