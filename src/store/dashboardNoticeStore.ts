import { create } from "zustand";

interface DashboardNotice {
  message: string;
  destination: string;
  userId: string;
}

interface DashboardNoticeStore {
  notice: DashboardNotice | null;
  setNotice: (notice: DashboardNotice) => void;
  dismissNotice: () => void;
}

export const useDashboardNoticeStore = create<DashboardNoticeStore>()((set) => ({
  notice: null,
  setNotice: (notice) => set({ notice }),
  dismissNotice: () => set({ notice: null }),
}));
