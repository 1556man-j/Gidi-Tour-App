import { create } from 'zustand';

/** A gift card code the person has entered at checkout (checked with the server, not saved on the phone). */
interface GiftCodeState {
  code: string | null;
  balanceGbp: number;
  set: (code: string, balanceGbp: number) => void;
  clear: () => void;
}

export const useGiftCode = create<GiftCodeState>((set) => ({
  code: null,
  balanceGbp: 0,
  set: (code, balanceGbp) => set({ code, balanceGbp }),
  clear: () => set({ code: null, balanceGbp: 0 }),
}));

/** Same rule as the server: use as much of the card as the total allows, but never leave under £1 to pay. */
export function giftSplit(totalGbp: number, balanceGbp: number) {
  let use = Math.min(balanceGbp, totalGbp);
  if (totalGbp - use > 0 && totalGbp - use < 1) use = Math.max(0, totalGbp - 1);
  use = Math.round(use * 100) / 100;
  return { use, pay: Math.max(0, Math.round((totalGbp - use) * 100) / 100) };
}
