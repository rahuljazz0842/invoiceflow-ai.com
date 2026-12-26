import { View, useWindowDimensions } from "react-native";
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Line,
  Circle,
} from "react-native-svg";
import { useTheme } from "../theme";
import { Label, Row } from "./ui";
import { money } from "../utils/finance";
import type { Currency } from "../types";
export function RevenueChart({
  values,
  labels,
  currency,
  expenses,
}: {
  values: number[];
  labels: string[];
  currency: Currency;
  expenses?: number[];
}) {
  const { colors: c } = useTheme();
  const { width } = useWindowDimensions();
  const max = Math.max(...values, ...(expenses || []), 100);
  const W = 720,
    H = 160;
  const point = (v: number, i: number) => [
    (i * W) / Math.max(values.length - 1, 1),
    H - (v / max) * (H - 15),
  ];
  const path = (list: number[]) =>
    list
      .map((v, i) => {
        const [x, y] = point(v, i);
        if (!i) return `M${x},${y}`;
        const [px, py] = point(list[i - 1], i - 1);
        const middle = (px + x) / 2;
        return `C${middle},${py} ${middle},${y} ${x},${y}`;
      })
      .join(" ");
  const p = path(values);
  return (
    <View style={{ gap: 12 }}>
      <Row style={{ alignItems: "stretch", gap: 10 }}>
        <View
          style={{
            justifyContent: "space-between",
            width: width < 500 ? 47 : 60,
            height: 180,
          }}
        >
          {[1, 0.5, 0].map((v) => (
            <Label key={v} size={10} muted>
              {money(v * max, currency, true)}
            </Label>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Svg
            width="100%"
            height={180}
            viewBox={`-5 -8 ${W + 10} ${H + 20}`}
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.primary} stopOpacity="0.12" />
                <Stop offset="1" stopColor={c.primary} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            {[0, 0.5, 1].map((v) => (
              <Line
                key={v}
                x1={0}
                x2={W}
                y1={H * v}
                y2={H * v}
                stroke={c.border}
                strokeDasharray="2 6"
              />
            ))}
            <Path d={`${p} L${W},${H} L0,${H} Z`} fill="url(#fill)" />
            <Path
              d={p}
              stroke={c.primary}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {expenses && (
              <Path
                d={path(expenses)}
                stroke={c.warning}
                strokeWidth={2}
                fill="none"
                strokeDasharray="6 5"
              />
            )}
            {values.map((v, i) => {
              const [x, y] = point(v, i);
              return (
                <Circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i === values.length - 1 ? 5 : 0}
                  fill={c.accent}
                  stroke={c.primary}
                  strokeWidth={2}
                />
              );
            })}
          </Svg>
          <Row style={{ justifyContent: "space-between" }}>
            {labels.map((label, i) => (
              <Label key={i} size={10} muted>
                {label}
              </Label>
            ))}
          </Row>
        </View>
      </Row>
    </View>
  );
}
