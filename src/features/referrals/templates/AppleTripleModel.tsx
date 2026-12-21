import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, UserRound } from "lucide-react";
import { getTripleModel, startTripleModel, type TripleModelProgress } from "@/api/referrals";
import { Button } from "@/components/shared/Button";
import { useT } from "@/i18n/I18nProvider";
import { useAuth } from "@/state/AuthContext";
import { tripleModelFillCount } from "../tripleModel";
import "./apple-triple-model.css";

type Selection =
  | { kind: "self" }
  | { kind: "direct"; index: number }
  | { kind: "second"; branch: number; slot: number };

const SELF = { x: 180, y: 38 };
const DIRECTS = [{ x: 68, y: 132 }, { x: 180, y: 132 }, { x: 292, y: 132 }];
const LEAVES = DIRECTS.map(direct => [
  { x: direct.x - 34, y: 246 },
  { x: direct.x, y: 246 },
  { x: direct.x + 34, y: 246 },
]);

export function AppleTripleModel() {
  const t = useT();
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Selection>({ kind: "self" });
  const progress = useQuery({
    queryKey: ["triple-model"],
    queryFn: getTripleModel,
  });
  const start = useMutation({
    mutationFn: startTripleModel,
    onSuccess: async (data) => {
      queryClient.setQueryData(["triple-model"], data);
      if (data.gold_rank) await refreshUser();
    },
  });
  const data = progress.data;
  useEffect(() => {
    if (data?.gold_rank && !user?.gold_rank) void refreshUser();
  }, [data?.gold_rank, refreshUser, user?.gold_rank]);
  const fill = tripleModelFillCount(data);
  const detail = useMemo(() => objectiveText(t, data, selected), [t, data, selected]);

  return <section className="apple-triple-model" aria-labelledby="apple-triple-model-title">
    <header className="apple-triple-model-header">
      <p>{t("referral.tripleEyebrow")}</p>
      <h2 id="apple-triple-model-title">{t("referral.tripleTitle")}</h2>
      <p>{t("referral.tripleSubtitle")}</p>
    </header>
    {progress.isPending && !data && <p className="apple-triple-model-status">{t("common.loading")}</p>}
    {progress.isError && <div className="apple-triple-model-status">
      <p role="alert">{t("referral.tripleLoadError")}</p>
      <Button variant="secondary" onClick={() => progress.refetch()}>{t("common.retry")}</Button>
    </div>}
    {data && <>
      <TripleDiagram data={data} selected={selected} onSelect={setSelected} youLabel={t("referral.tripleYou")} openLabel={t("referral.tripleOpen")} memberLabel={t("referral.tripleMember")} />
      <p className="apple-triple-fill" aria-live="polite">{t("referral.tripleFill", { filled: String(fill.filled), total: String(fill.total) })}</p>
      <p className="apple-triple-detail">{detail}</p>
      <div className="apple-triple-actions">
        {!data.started && <button type="button" className="apple-triple-start" disabled={start.isPending} onClick={() => start.mutate()}>
          {start.isPending ? t("referral.tripleStarting") : t("referral.tripleStart")}
        </button>}
        {data.started && !data.completed && <p className="apple-triple-started">{t("referral.tripleStarted")}</p>}
        {data.completed && <p className="apple-triple-complete"><Check size={18} aria-hidden="true" />{t("referral.tripleComplete")}</p>}
        {start.isError && <p role="alert">{t("referral.tripleStartError")}</p>}
      </div>
    </>}
  </section>;
}

function TripleDiagram({
  data,
  selected,
  onSelect,
  youLabel,
  openLabel,
  memberLabel,
}: {
  data: TripleModelProgress;
  selected: Selection;
  onSelect: (selection: Selection) => void;
  youLabel: string;
  openLabel: string;
  memberLabel: string;
}) {
  const directs = data.directs.slice(0, 3);
  return <div className="apple-triple-diagram" dir="ltr" role="group">
    <svg className="apple-triple-arrows" viewBox="0 0 360 292" aria-hidden="true">
      <defs>
        <marker id="apple-triple-arrow-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1.2 L 8.5 5 L 0 8.8 Z" fill="#7b8494" />
        </marker>
        <marker id="apple-triple-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1.2 L 8.5 5 L 0 8.8 Z" fill="#3ee08a" />
        </marker>
      </defs>
      {DIRECTS.map((direct, index) => (
        <Arrow key={`direct-${index}`} from={SELF} to={direct} filled={directs[index]?.qualified ?? false} />
      ))}
      {DIRECTS.map((direct, branch) => LEAVES[branch].map((leaf, slot) => (
        <Arrow key={`leaf-${branch}-${slot}`} from={direct} to={leaf} filled={Boolean(directs[branch]?.second_level[slot])} compact />
      )))}
    </svg>
    <TripleNode
      point={SELF}
      size="self"
      label={youLabel}
      filled={data.self_qualified}
      selected={selected.kind === "self"}
      onSelect={() => onSelect({ kind: "self" })}
    />
    {directs.map((branch, index) => (
      <TripleNode
        key={`direct-node-${index}`}
        point={DIRECTS[index]}
        size="direct"
        label={branch.name || openLabel}
        filled={branch.qualified}
        selected={selected.kind === "direct" && selected.index === index}
        onSelect={() => onSelect({ kind: "direct", index })}
      />
    ))}
    {directs.map((branch, index) => branch.second_level.slice(0, 3).map((filled, slot) => (
      <TripleNode
        key={`leaf-node-${index}-${slot}`}
        point={LEAVES[index][slot]}
        size="leaf"
        label={filled ? memberLabel : openLabel}
        filled={filled}
        selected={selected.kind === "second" && selected.branch === index && selected.slot === slot}
        onSelect={() => onSelect({ kind: "second", branch: index, slot })}
      />
    )))}
  </div>;
}

function Arrow({ from, to, filled, compact = false }: { from: { x: number; y: number }; to: { x: number; y: number }; filled: boolean; compact?: boolean }) {
  const startGap = compact ? 20 : 24;
  const endGap = compact ? 18 : 24;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const x1 = from.x + (dx / length) * startGap;
  const y1 = from.y + (dy / length) * startGap;
  const x2 = to.x - (dx / length) * endGap;
  const y2 = to.y - (dy / length) * endGap;
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + (compact ? 8 : 14);
  return <path
    className={`apple-triple-arrow${filled ? " is-filled" : ""}`}
    d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
    markerEnd={`url(#${filled ? "apple-triple-arrow-green" : "apple-triple-arrow-gray"})`}
  />;
}

function TripleNode({
  point,
  size,
  label,
  filled,
  selected,
  onSelect,
}: {
  point: { x: number; y: number };
  size: "self" | "direct" | "leaf";
  label: string;
  filled: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return <button
    type="button"
    className={`apple-triple-node apple-triple-node-${size}${filled ? " is-filled" : " is-empty"}${selected ? " is-selected" : ""}`}
    style={{ left: `${(point.x / 360) * 100}%`, top: `${(point.y / 292) * 100}%` }}
    aria-pressed={selected}
    onClick={onSelect}
  >
    <span className="apple-triple-cycle" aria-hidden="true">
      <UserRound size={size === "leaf" ? 13 : size === "self" ? 22 : 18} />
      {filled && <i className="apple-triple-check"><Check size={size === "leaf" ? 9 : 11} /></i>}
    </span>
    <small>{label}</small>
  </button>;
}

function objectiveText(
  t: ReturnType<typeof useT>,
  data: TripleModelProgress | undefined,
  selected: Selection,
) {
  if (!data) return "";
  if (selected.kind === "self") {
    return data.self_qualified ? t("referral.tripleSelfDone") : t("referral.tripleSelfNeed", { amount: data.capital_required });
  }
  const branch = data.directs[selected.kind === "direct" ? selected.index : selected.branch];
  if (!branch) return "";
  if (selected.kind === "direct") {
    if (branch.branch_complete) return t("referral.tripleDirectDone", { name: branch.name || t("referral.tripleOpen") });
    if (!branch.name) return t("referral.tripleDirectEmpty");
    if (!branch.qualified) return t("referral.tripleDirectNeed", { name: branch.name, amount: data.capital_required });
    return t("referral.tripleDirectWait", { name: branch.name, count: String(branch.second_level_qualified) });
  }
  return branch.second_level[selected.slot]
    ? t("referral.tripleSecondDone")
    : t("referral.tripleSecondNeed", { amount: data.capital_required });
}
