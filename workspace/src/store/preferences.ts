import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
interface Preferences {
  appearance: "light" | "dark" | "system";
  demoSession: boolean;
  toast: string;
  setAppearance: (v: Preferences["appearance"]) => void;
  setDemoSession: (v: boolean) => void;
  notify: (message: string) => void;
}
export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      appearance: "light",
      demoSession: true,
      toast: "",
      setAppearance: (appearance) => set({ appearance }),
      setDemoSession: (demoSession) => set({ demoSession }),
      notify: (toast) => set({ toast }),
    }),
    {
      name: "invoiceflow-preferences",
      version: 1,
      migrate: (stored) => {
        const previous = stored as Partial<Preferences>;
        return {
          ...previous,
          appearance: previous.appearance === "dark" ? "dark" : "light",
        };
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        appearance: s.appearance,
        demoSession: s.demoSession,
      }),
    },
  ),
);
