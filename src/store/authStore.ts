import { create } from "zustand";

import { User } from "@/types/auth";

interface AuthStore {
  user: User | null;

  setAuth: (user: User) => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()((set) => ({
  user: null,

  setAuth: (user) => set({ user }),

  logout: async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      set({ user: null });
    }
  },
}));
