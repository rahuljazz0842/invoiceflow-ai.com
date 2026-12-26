import { useColorScheme } from "react-native";
import { usePreferences } from "../store/preferences";
import { useMembershipAppearance } from "../store/membershipAppearance";
const light = {
  background: "#F5F5F0",
  surface: "#FFFFFF",
  raised: "#EEEEE7",
  text: "#182C27",
  secondary: "#758079",
  border: "#E5E8DF",
  primary: "#245C46",
  onPrimary: "#FFFFFF",
  primarySoft: "#E8F0E8",
  accent: "#D8F36A",
  onAccent: "#203728",
  heroLine: "#345C4D",
  heroAccentSoft: "#315343",
  success: "#15803D",
  successSoft: "#EAF7EF",
  warning: "#9A5D06",
  warningSoft: "#FFF5DF",
  danger: "#DC2626",
  dangerSoft: "#FFF0EF",
  info: "#2563EB",
  infoSoft: "#ECF2FF",
  white: "#FFFFFF",
  hero: "#193D30",
  heroMuted: "#B4C8BA",
  chart: "#6F9F7B",
  overlay: "#11182766",
};
const dark: typeof light = {
  background: "#111C18",
  surface: "#1A2922",
  raised: "#24362C",
  text: "#F0F3E9",
  secondary: "#9DADA2",
  border: "#2F4035",
  primary: "#D8F36A",
  onPrimary: "#203728",
  primarySoft: "#30402A",
  accent: "#D8F36A",
  onAccent: "#203728",
  heroLine: "#3D5A46",
  heroAccentSoft: "#344E3C",
  success: "#69D89A",
  successSoft: "#19382D",
  warning: "#F6C56E",
  warningSoft: "#3C311C",
  danger: "#FF9691",
  dangerSoft: "#40262C",
  info: "#8EBBFF",
  infoSoft: "#213351",
  white: "#FFFFFF",
  hero: "#203C2D",
  heroMuted: "#B4C8BA",
  chart: "#C2DC77",
  overlay: "#00000099",
};
export const tokens = {
  radius: { small: 10, card: 18, large: 24 },
  spacing: [0, 4, 8, 12, 16, 20, 24, 32, 40, 48],
  type: {
    display: 40,
    h1: 28,
    h2: 20,
    h3: 16,
    body: 14,
    small: 12,
    caption: 11,
    button: 14,
    numeric: 30,
  },
};
export type Palette = typeof light;
export function useTheme() {
  const paid = useMembershipAppearance((s) => s.paid);
  const appearance = usePreferences((s) => s.appearance);
  const system = useColorScheme();
  const isDark =
    appearance === "dark" || (appearance === "system" && system === "dark");
  const base = isDark ? dark : light;
  const colors = paid
    ? {
        ...base,
        primary: isDark ? "#E8C766" : "#886214",
        onPrimary: isDark ? "#30230A" : "#FFFFFF",
        primarySoft: isDark ? "#3B3018" : "#FBF0D4",
        accent: "#F0D37D",
        onAccent: "#392A0D",
        hero: isDark ? "#3A2B12" : "#574016",
        heroLine: "#80632D",
        heroAccentSoft: "#735922",
        heroMuted: "#E6D5AF",
        chart: isDark ? "#E8C766" : "#B78A32",
      }
    : base;
  return { colors, isDark };
}
