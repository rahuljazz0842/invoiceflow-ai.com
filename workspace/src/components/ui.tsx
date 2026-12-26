import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal as NativeModal,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  type ViewStyle,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  X,
  Check,
  ChevronDown,
  Search,
  AlertCircle,
  FileText,
  type AppIcon,
} from "@/src/components/icons";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "../theme";
import { iconColors } from "../theme/iconColors";
import { IconTile } from "./Brand";
import { usePreferences } from "../store/preferences";
export function Label({
  children,
  size = 14,
  weight = "400",
  muted = false,
  color,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: "400" | "500" | "600" | "700" | "800";
  muted?: boolean;
  color?: string;
  style?: import("react-native").TextStyle;
}) {
  const { colors: c } = useTheme();
  return (
    <Text
      style={[
        {
          color: color || (muted ? c.secondary : c.text),
          fontSize: size,
          fontWeight: weight,
          lineHeight: size * 1.45,
          fontVariant: ["tabular-nums"],
          letterSpacing: size >= 25 ? -0.9 : size >= 16 ? -0.35 : 0,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Row({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, style]}
    >
      {children}
    </View>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const { colors: c } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderColor: c.border,
          borderWidth: 1,
          borderRadius: 24,
          padding: 20,
          gap: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Button({
  title,
  onPress,
  icon: Icon,
  leadingIcon,
  variant = "primary",
  loading = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  icon?: AppIcon;
  leadingIcon?: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { colors: c } = useTheme();
  const fg =
    variant === "primary"
      ? c.onPrimary
      : variant === "danger"
        ? c.danger
        : variant === "ghost"
          ? c.secondary
          : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={loading || disabled}
      onPress={() => {
        if (Platform.OS !== "web") void Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 11,
          borderRadius: 16,
          backgroundColor:
            variant === "primary"
              ? c.primary
              : variant === "danger"
                ? c.dangerSoft
                : variant === "secondary"
                  ? c.surface
                  : "transparent",
          borderWidth: variant === "secondary" ? 1 : 0,
          borderColor: c.border,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : leadingIcon ? (
        leadingIcon
      ) : Icon ? (
        <Icon size={18} color={fg} />
      ) : null}
      <Label color={fg} weight="600" size={13}>
        {title}
      </Label>
    </Pressable>
  );
}
export function IconButton({
  icon: Icon,
  onPress,
  label,
}: {
  icon: AppIcon;
  onPress: () => void;
  label: string;
}) {
  const { colors: c, isDark } = useTheme();
  const palette = iconColors(Icon, isDark);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 22,
        backgroundColor: pressed ? c.raised : palette.background,
        borderWidth: 1,
        borderColor: c.border,
      })}
    >
      <Icon size={20} color={palette.foreground} />
    </Pressable>
  );
}
export function Input({
  label,
  error,
  ...props
}: TextInputProps & { label?: string; error?: string }) {
  const { colors: c } = useTheme();
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 7, flexGrow: 1 }}>
      {label && (
        <Label size={12} weight="600">
          {label}
        </Label>
      )}
      <View>
        <TextInput
          accessibilityLabel={label || props.placeholder}
          placeholderTextColor={c.secondary}
          {...props}
          secureTextEntry={props.secureTextEntry && !visible}
          style={[
            {
              minHeight: 48,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: error ? c.danger : c.border,
              backgroundColor: c.surface,
              color: c.text,
              paddingHorizontal: 13,
              paddingVertical: 12,
              fontSize: 14,
            },
            props.multiline && { minHeight: 100, textAlignVertical: "top" },
            props.style,
            props.secureTextEntry && { paddingRight: 52 },
          ]}
        />
        {props.secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? "Hide password" : "Show password"}
            onPress={() => setVisible(!visible)}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: 48,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {visible ? (
              <EyeOff size={20} color={c.secondary} />
            ) : (
              <Eye size={20} color={c.secondary} />
            )}
          </Pressable>
        )}
      </View>
      {error && (
        <Label size={12} color={c.danger}>
          {error}
        </Label>
      )}
    </View>
  );
}
export function SearchInput({
  value,
  onChangeText,
  placeholder = "Search…",
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
}) {
  const { colors: c } = useTheme();
  return (
    <Row
      style={{
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 14,
        paddingLeft: 14,
      }}
    >
      <Search size={17} color={c.secondary} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.secondary}
        style={{
          minHeight: 48,
          flex: 1,
          color: c.text,
          fontSize: 13,
          paddingRight: 12,
        }}
      />
      {value ? (
        <Pressable
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          style={{ padding: 12 }}
        >
          <X size={16} color={c.secondary} />
        </Pressable>
      ) : null}
    </Row>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (s: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const { colors: c } = useTheme();
  return (
    <View style={{ gap: 7, flexGrow: 1 }}>
      <Label size={12} weight="600">
        {label}
      </Label>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={() => setOpen(true)}
        style={{
          minHeight: 48,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 14,
          paddingHorizontal: 13,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          backgroundColor: c.surface,
        }}
      >
        <Label>{value || "Select…"}</Label>
        <ChevronDown size={16} color={c.secondary} />
      </Pressable>
      <Modal title={label} visible={open} onClose={() => setOpen(false)}>
        {options.map((option) => (
          <Pressable
            key={option}
            onPress={() => {
              onChange(option);
              setOpen(false);
            }}
            style={{
              paddingVertical: 15,
              flexDirection: "row",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Label>{option}</Label>
            {value === option && <Check size={17} color={c.primary} />}
          </Pressable>
        ))}
      </Modal>
    </View>
  );
}
export function Modal({
  title,
  visible,
  onClose,
  children,
}: {
  title: string;
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { colors: c } = useTheme();
  return (
    <NativeModal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          backgroundColor: c.overlay,
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 560,
            maxHeight: "90%",
            backgroundColor: c.surface,
            borderRadius: 22,
            padding: 24,
            gap: 20,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <Label size={20} weight="700">
              {title}
            </Label>
            <IconButton icon={X} onPress={onClose} label="Close dialog" />
          </Row>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </NativeModal>
  );
}
export function ConfirmDialog({
  visible,
  title,
  description,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  description: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal visible={visible} title={title} onClose={onClose}>
      <Label muted>{description}</Label>
      <Row>
        <Button title="Cancel" variant="secondary" onPress={onClose} />
        <Button title="Delete" variant="danger" onPress={onConfirm} />
      </Row>
    </Modal>
  );
}
export function Badge({ status }: { status: string }) {
  const { colors: c } = useTheme();
  const success = ["Paid", "Excellent", "Recorded"].includes(status);
  const danger = ["Overdue", "Critical", "High Risk"].includes(status);
  const warning = [
    "Partially Paid",
    "High priority",
    "Slow Payer",
    "Due today",
  ].includes(status);
  const neutral = ["Draft", "Cancelled"].includes(status);
  return (
    <View
      style={{
        backgroundColor: success
          ? c.successSoft
          : danger
            ? c.dangerSoft
            : warning
              ? c.warningSoft
              : neutral
                ? c.raised
                : c.primarySoft,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 6,
        alignSelf: "flex-start",
      }}
    >
      <Label
        size={10}
        weight="600"
        color={
          success
            ? c.success
            : danger
              ? c.danger
              : warning
                ? c.warning
                : neutral
                  ? c.secondary
                  : c.primary
        }
      >
        {status}
      </Label>
    </View>
  );
}
export function Avatar({
  name,
  index = 0,
  size = 40,
}: {
  name: string;
  index?: number;
  size?: number;
}) {
  const { colors: c } = useTheme();
  const fg = [c.primary, c.info, c.success, c.warning][index % 4];
  const bg = [c.primarySoft, c.infoSoft, c.successSoft, c.warningSoft][
    index % 4
  ];
  return (
    <View
      style={{
        height: size,
        width: size,
        borderRadius: 12,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Label size={size / 3} weight="700" color={fg}>
        {name
          .split(" ")
          .slice(0, 2)
          .map((s) => s[0])
          .join("")
          .toUpperCase()}
      </Label>
    </View>
  );
}
export function SectionHeader({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
}) {
  const { colors: c } = useTheme();
  return (
    <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
      <View style={{ gap: 3 }}>
        <Label size={17} weight="700">
          {title}
        </Label>
        {subtitle && (
          <Label muted size={12}>
            {subtitle}
          </Label>
        )}
      </View>
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Label color={c.primary} size={12} weight="600">
            {action} →
          </Label>
        </Pressable>
      )}
    </Row>
  );
}
export function Chips({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  const { colors: c } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 5 }}
    >
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityState={{ selected: option === value }}
          onPress={() => onChange(option)}
          style={{
            minHeight: 40,
            paddingHorizontal: 13,
            justifyContent: "center",
            borderRadius: 20,
            backgroundColor: option === value ? c.primary : c.surface,
          }}
        >
          <Label
            weight={option === value ? "600" : "400"}
            size={12}
            color={option === value ? c.onPrimary : c.secondary}
          >
            {option}
          </Label>
        </Pressable>
      ))}
    </ScrollView>
  );
}
export function EmptyState({
  title = "Nothing here yet",
  description = "Your records will appear here.",
  action,
  onAction,
}: {
  title?: string;
  description?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ padding: 40, alignItems: "center", gap: 12 }}>
      <IconTile icon={FileText} size={68} />
      <Label size={18} weight="600">
        {title}
      </Label>
      <Label muted style={{ textAlign: "center" }}>
        {description}
      </Label>
      {action && onAction && <Button title={action} onPress={onAction} />}
    </View>
  );
}
export function Skeleton() {
  const { colors: c } = useTheme();
  return (
    <View style={{ gap: 18 }}>
      {[1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={{
            height: i === 1 ? 150 : 85,
            backgroundColor: c.raised,
            borderRadius: 24,
          }}
        />
      ))}
    </View>
  );
}
export function Screen({
  title,
  subtitle,
  children,
  action,
  footer,
  back = false,
  refreshing = false,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  back?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={c.primary}
            />
          ) : undefined
        }
        contentContainerStyle={{
          paddingHorizontal: width < 600 ? 20 : 40,
          paddingTop: width < 900 ? Math.max(insets.top, 16) + 12 : 30,
          paddingBottom: 40,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 1180,
            alignSelf: "center",
            gap: 24,
          }}
        >
          {(title || subtitle || action || back) && (
            <Row
              style={{
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <Row style={{ flexShrink: 1 }}>
                {back && (
                  <IconButton
                    icon={ArrowLeft}
                    label="Go back"
                    onPress={() =>
                      router.canGoBack() ? router.back() : router.replace("/")
                    }
                  />
                )}
                <View style={{ gap: 5, flexShrink: 1 }}>
                  <Label size={width < 600 ? 28 : 32} weight="700">
                    {title}
                  </Label>
                  {subtitle && (
                    <Label muted size={13}>
                      {subtitle}
                    </Label>
                  )}
                </View>
              </Row>
              {action}
            </Row>
          )}
          <Animated.View
            entering={FadeInDown.duration(260)}
            style={{ gap: 24 }}
          >
            {children}
          </Animated.View>
        </View>
      </ScrollView>
      {footer && (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 12),
            borderTopWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
          }}
        >
          <View style={{ width: "100%", maxWidth: 1180, alignSelf: "center" }}>
            {footer}
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
export function ErrorState({
  retry,
  message,
}: {
  retry: () => void;
  message?: string;
}) {
  const { colors: c } = useTheme();
  return (
    <Card>
      <AlertCircle color={c.danger} size={24} />
      <Label weight="600">We couldn’t load your workspace.</Label>
      <Label muted>
        {message || "Check your connection and configuration, then try again."}
      </Label>
      <Button title="Try again" onPress={retry} />
    </Card>
  );
}
export function Toast() {
  const toast = usePreferences((s) => s.toast);
  const notify = usePreferences((s) => s.notify);
  const { colors: c } = useTheme();
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(timer);
    }
  }, [toast, notify]);
  if (!toast) return null;
  return (
    <Pressable
      accessibilityRole="alert"
      onPress={() => notify("")}
      style={{
        position: "absolute",
        bottom: 94,
        alignSelf: "center",
        maxWidth: "90%",
        backgroundColor: c.text,
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 12,
        zIndex: 999,
      }}
    >
      <Text style={{ color: c.background, fontSize: 13 }}>{toast}</Text>
    </Pressable>
  );
}
export const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  grow: { flex: 1 },
  stack: { gap: 16 },
});
