import { Link } from "react-router-dom";
import { useT } from "@/i18n/I18nProvider";
import { Skeleton } from "@/components/shared/Skeleton";
import type { WalletAsset } from "@/api/wallet";
import type { WalletHomeModel } from "../useWalletHome";
import { ArrowUp, ChevronRight, Coins, Eye, EyeOff, Plus, Users } from "lucide-react";
import { TeamPage } from "@/features/referrals/TeamPage";
import { CopyTradePage } from "@/features/copy/CopyTradePage";
import { WalletCoinPreview } from "../components/WalletCoinPreview";
import { AppleHomePromo } from "./AppleHomePromo";
import "./apple-wallet.css";

function suffixUsd(value: string | undefined) {
  const amount = Number(value ?? "0");
  if (!Number.isFinite(amount)) return "0.00$";
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}$`;
}

function portfolioMove(assets: WalletAsset[]) {
  let current = 0;
  let baseline = 0;
  for (const asset of assets) {
    const value = Number(asset.value_usd);
    const change = Number(asset.price_change_24h.replace(/[%+\s,]/g, ""));
    if (!Number.isFinite(value) || value === 0 || !Number.isFinite(change)) continue;
    const factor = 1 + change / 100;
    if (factor <= 0) continue;
    current += value;
    baseline += value / factor;
  }
  if (baseline <= 0) return { dollars: 0, percent: 0 };
  const dollars = current - baseline;
  return { dollars, percent: (dollars / baseline) * 100 };
}

function moveLabel(dollars: number, percent: number) {
  const money = `${dollars < 0 ? "-" : ""}${Math.abs(dollars).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
  const rate = `${percent < 0 ? "-" : ""}${Math.abs(percent).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;
  return `${money} | ${rate}`;
}

export function AppleWalletHome({ model }: { model: WalletHomeModel }) {
  const t = useT();
  const { isPending, isError, wallet, displayMoney, balanceHidden, setBalanceHidden, assets } = model;
  const move = portfolioMove(assets);
  return <main className="apple-home">
    <section className="apple-balance-card" aria-label={t("wallet.totalBalance")}>
      <div className="apple-balance-card-top">
        <span>{t("wallet.totalBalance")}</span>
        <button type="button" aria-label={t(balanceHidden ? "wallet.showBalance" : "wallet.hideBalance")} onClick={() => setBalanceHidden(value => !value)}>{balanceHidden ? <Eye size={18}/> : <EyeOff size={18}/>}</button>
      </div>
      {isPending ? <Skeleton className="apple-balance-card-skeleton" /> : isError ? <p className="apple-balance-card-error">{t("wallet.balanceUnavailable")}</p> : <p className="apple-balance-card-amount" data-tour="balance" dir="ltr">{balanceHidden ? "••••••" : suffixUsd(wallet?.total_balance)}</p>}
      {!isPending && !isError && <p className="apple-balance-card-change" dir="ltr">{balanceHidden ? "•••• | ••••" : moveLabel(move.dollars, move.percent)}</p>}
      <a className="apple-balance-card-assets" href="#apple-home-assets">
        <span><Coins size={18} aria-hidden="true" />{t("wallet.assets")}</span>
        <span dir="ltr">{isPending || isError ? "—" : displayMoney(wallet?.total_balance)}<ChevronRight className="apple-balance-card-chevron" size={18} aria-hidden="true" /></span>
      </a>
      <nav className="apple-balance-card-actions" aria-label={t("wallet.actions")}>
        <Link to="/receive" data-tour="deposit"><Plus size={18} aria-hidden="true" />{t("wallet.deposit")}</Link>
        <Link to="/send"><ArrowUp size={18} aria-hidden="true" />{t("wallet.withdraw")}</Link>
      </nav>
    </section>
    <AppleHomePromo />
    <section id="apple-home-assets" className="apple-assets" aria-labelledby="apple-assets-title">
      <div className="apple-section-heading">
        <h2 id="apple-assets-title">{t("wallet.assets")}</h2>
        <Link to="/market">{t("wallet.promoAll")}</Link>
      </div>
      <WalletCoinPreview assets={assets} hidden={balanceHidden}/>
    </section>
    <CopyTradePage preview />
    <TeamPage embedded />
    <Link className="apple-home-team" to="/team"><Users size={18} aria-hidden="true" />{t("referral.team")}</Link>
  </main>;
}
