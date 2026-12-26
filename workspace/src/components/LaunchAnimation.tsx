import { useEffect } from "react";
import { StyleSheet, Text, useColorScheme } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { brand } from "../constants/brand";

// Same geometry as BrandMark (src/components/Brand.tsx) so the intro
// resolves into the exact logo used everywhere else in the app.
const F_PATH = "M7 25V9a3 3 0 0 1 3-3h15l-5 6H13v5h10l-5 6h-5v2";
const F_LENGTH = 90; // measured path length (~88.1) plus a little slack
const TILE = 104;
const GREEN = "#245C46";
const LIME = "#D8F36A";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Keep these in sync with the expo-splash-screen colors in app.json so the
// native splash hands over to this screen without a visible jump.
export const launchBackground = { light: "#F5F5F0", dark: "#111C18" };

export function LaunchAnimation({ onDone }: { onDone: () => void }) {
  const isDark = useColorScheme() === "dark";
  const reduceMotion = useReducedMotion();

  const tile = useSharedValue(0);
  const draw = useSharedValue(0);
  const dot = useSharedValue(0);
  const words = useSharedValue(0);
  const exit = useSharedValue(0);

  useEffect(() => {
    // The JS screen now covers everything, so release the native splash.
    const frame = requestAnimationFrame(() => SplashScreen.hide());

    if (reduceMotion) {
      tile.value = 1;
      draw.value = 1;
      dot.value = 1;
      words.value = 1;
      exit.value = withDelay(600, withTiming(1, { duration: 250 }));
      const timer = setTimeout(onDone, 900);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    }

    // 1. Tile pops in  2. F draws itself  3. Lime dot lands
    // 4. Wordmark rises  5. Everything lifts away into the app
    tile.value = withTiming(1, {
      duration: 460,
      easing: Easing.out(Easing.back(1.6)),
    });
    draw.value = withDelay(
      220,
      withTiming(1, { duration: 760, easing: Easing.bezier(0.65, 0, 0.35, 1) }),
    );
    dot.value = withDelay(900, withSpring(1, { damping: 7, stiffness: 220 }));
    words.value = withDelay(
      1020,
      withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }),
    );
    exit.value = withDelay(
      2050,
      withTiming(1, { duration: 420, easing: Easing.in(Easing.cubic) }),
    );
    const timer = setTimeout(onDone, 2500);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [reduceMotion, onDone, tile, draw, dot, words, exit]);

  const screenStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
  }));
  const tileStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, tile.value * 1.6),
    transform: [
      { scale: 0.55 + 0.45 * tile.value + 0.12 * exit.value },
      { rotate: `${(1 - tile.value) * -8}deg` },
    ],
  }));
  const fProps = useAnimatedProps(() => ({
    strokeDashoffset: F_LENGTH * (1 - draw.value),
  }));
  const dotProps = useAnimatedProps(() => ({
    r: 2.6 * dot.value,
  }));
  const wordsStyle = useAnimatedStyle(() => ({
    opacity: words.value,
    transform: [{ translateY: (1 - words.value) * 14 - exit.value * 8 }],
  }));

  const text = isDark ? "#F0F3E9" : "#182C27";
  const muted = isDark ? "#9DADA2" : "#5E6B64";
  const flow = isDark ? LIME : GREEN;

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityLabel={`${brand.name} is loading`}
      style={[
        StyleSheet.absoluteFill,
        styles.screen,
        {
          backgroundColor: isDark
            ? launchBackground.dark
            : launchBackground.light,
        },
        screenStyle,
      ]}
    >
      <Animated.View style={[styles.tile, tileStyle]}>
        <Svg
          width={TILE * 0.65}
          height={TILE * 0.65}
          viewBox="0 0 32 32"
          fill="none"
        >
          <AnimatedPath
            d={F_PATH}
            stroke="#FFFFFF"
            strokeWidth={3.1}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={F_LENGTH}
            animatedProps={fProps}
          />
          <AnimatedCircle
            cx={23.5}
            cy={25.5}
            fill={LIME}
            animatedProps={dotProps}
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.words, wordsStyle]}>
        <Text style={[styles.name, { color: text }]}>
          {brand.name === "InvoiceFlow" ? (
            <>
              Invoice<Text style={{ color: flow }}>Flow</Text>
            </>
          ) : (
            brand.name
          )}
        </Text>
        <Text style={[styles.tagline, { color: muted }]}>{brand.tagline}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    zIndex: 1000,
    elevation: 1000,
    alignItems: "center",
    justifyContent: "center",
    gap: 22,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: TILE * 0.3,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0B1F17",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  words: { alignItems: "center", gap: 6 },
  name: { fontSize: 30, fontWeight: "800", letterSpacing: -0.6 },
  tagline: { fontSize: 14, fontWeight: "500" },
});
