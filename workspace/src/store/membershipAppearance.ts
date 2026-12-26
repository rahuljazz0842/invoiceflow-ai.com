import { create } from "zustand";

// Display-only state: access is always decided by the verified server response.
export const useMembershipAppearance = create<{
  accountId: string | null;
  paid: boolean;
  set: (accountId: string | null, paid: boolean) => void;
}>((set) => ({
  accountId: null,
  paid: false,
  set: (accountId, paid) => set({ accountId, paid }),
}));
