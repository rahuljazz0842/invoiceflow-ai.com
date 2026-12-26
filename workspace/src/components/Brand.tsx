import { View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import type { AppIcon } from "@/src/components/icons";
import { useTheme } from "../theme";
import { iconColors } from "../theme/iconColors";

export function BrandMark({ size = 40 }: { size?: number }) {
  const { colors: c } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: c.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg
        width={size * 0.65}
        height={size * 0.65}
        viewBox="0 0 32 32"
        fill="none"
      >
        <Path
          d="M7 25V9a3 3 0 0 1 3-3h15l-5 6H13v5h10l-5 6h-5v2"
          stroke={c.onPrimary}
          strokeWidth={3.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x={21} y={23} width={5} height={5} rx={2.5} fill={c.accent} />
      </Svg>
    </View>
  );
}
export function IconTile({
  icon: Icon,
  size = 44,
  iconSize,
  tone = "green",
}: {
  icon: AppIcon;
  size?: number;
  iconSize?: number;
  tone?: "green" | "lime" | "warm" | "danger";
}) {
  const { colors: c, isDark } = useTheme();
  const palette = iconColors(Icon, isDark);
  const fg =
    tone === "lime"
      ? c.onAccent
      : tone === "warm"
        ? c.warning
        : tone === "danger"
          ? c.danger
          : palette.foreground;
  const bg =
    tone === "lime"
      ? c.accent
      : tone === "warm"
        ? c.warningSoft
        : tone === "danger"
          ? c.dangerSoft
          : palette.background;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: `${fg}24`,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={iconSize ?? size * 0.47} color={fg} />
    </View>
  );
}
