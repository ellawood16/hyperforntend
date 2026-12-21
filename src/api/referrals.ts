import { http } from "@/lib/http";

export type ReferralSummary = {
  total_invited: number;
  second_level_invited: number;
  valid_invited: number;
  vip_invited: number;
  lifetime_rewards_usdt: string;
  direct_rewards_usdt: string;
  second_level_rewards_usdt: string;
  page: number;
  total_pages: number;
  referrals: ReferralRow[];
};

export type ReferralRow = {
  referred_name: string;
  email_verified: boolean;
  valid: boolean;
  status: "awaiting_verification" | "inactive" | "active";
  total_usdt_deposited: string;
  first_deposit_amount: string | null;
  first_deposit_at: string | null;
  first_deposit_status: "confirming" | "processing" | "completed" | null;
  qualifying_deposit_amount: string | null;
  reward_status:
    | "paid"
    | "awaiting_deposit"
    | "deposit_below_threshold"
    | "deposit_threshold_not_met"
    | "legacy_deposit_no_reward"
    | "reward_pending";
  reward_amount: string;
  created_at: string;
};

export function getReferrals(page = 1, pageSize = 10) {
  return http.get<ReferralSummary>("/api/referral/my-referrals/", { page, page_size: pageSize });
}

export type TripleModelBranch = {
  name: string;
  qualified: boolean;
  capital_usdt: string;
  second_level_qualified: number;
  second_level: boolean[];
  branch_complete: boolean;
};

export type TripleModelProgress = {
  started: boolean;
  started_at: string | null;
  completed: boolean;
  completed_at: string | null;
  gold_rank: boolean;
  capital_required: string;
  capital_usdt: string;
  self_qualified: boolean;
  directs_qualified: number;
  branches_complete: number;
  objectives_met: boolean;
  directs: TripleModelBranch[];
};

export function getTripleModel() {
  return http.get<TripleModelProgress>("/api/referral/triple-model/");
}

export function startTripleModel() {
  return http.post<TripleModelProgress>("/api/referral/triple-model/start/");
}

export function checkInvite(code: string) {
  return http.get<{ valid: true }>(`/api/referral/invite/${encodeURIComponent(code)}/`);
}
