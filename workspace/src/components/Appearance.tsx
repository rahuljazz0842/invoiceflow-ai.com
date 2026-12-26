import { Pressable, View } from "react-native";
import { Moon, Sun, Monitor } from "@/src/components/icons";
import { useTheme } from "../theme";
import { usePreferences } from "../store/preferences";
import { IconButton, Label, Row } from "./ui";

export function ThemeToggle() {
  const { isDark } = useTheme();
  const setAppearance = usePreferences((s) => s.setAppearance);
  return (
    <IconButton
      icon={isDark ? Sun : Moon}
      label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onPress={() => setAppearance(isDark ? "light" : "dark")}
    />
  );
}

export function AppearancePicker() {
  const { colors: c } = useTheme();
  const appearance = usePreferences((s) => s.appearance);
  const setAppearance = usePreferences((s) => s.setAppearance);
  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ] as const;
  return (
    <View style={{ gap: 12 }}>
      <Row style={{ gap: 10 }}>
        {options.map((option) => {
          const selected = appearance === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${option.label} appearance`}
              onPress={() => setAppearance(option.value)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 92,
                padding: 12,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: selected ? c.primary : c.border,
                backgroundColor: selected
                  ? c.primarySoft
                  : pressed
                    ? c.raised
                    : c.surface,
                alignItems: "center",
                justifyContent: "center",
                gap: 9,
              })}
            >
              <option.icon
                size={23}
                color={selected ? c.primary : c.secondary}
              />
              <Label
                size={12}
                weight={selected ? "600" : "400"}
                color={selected ? c.primary : c.secondary}
              >
                {option.label}
              </Label>
            </Pressable>
          );
        })}
      </Row>
      <Label size={11} muted>
        {appearance === "system"
          ? "Matches your phone’s appearance automatically."
          : "Your appearance choice is saved on this device."}
      </Label>
    </View>
  );
}
