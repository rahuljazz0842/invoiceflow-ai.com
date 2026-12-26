import { Tabs, router, usePathname } from "expo-router";
import { View, Text, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  House,
  Files,
  ContactRound,
  ChartNoAxesCombined,
  Grid2X2,
  ChevronDown,
  ArrowUpRight,
  LifeBuoy,
  ShieldCheck,
  type AppIcon,
} from "@/src/components/icons";
import { useTheme } from "../../theme";
import { BrandMark, IconTile } from "../../components/Brand";
import { Label, Row, Avatar } from "../../components/ui";
import { useData } from "../../hooks/useData";
import { brand, mockMode } from "../../constants/brand";
const routes = [
  {
    name: "index",
    label: "Overview",
    mobile: "Home",
    path: "/",
    icon: House,
  },
  {
    name: "invoices",
    label: "Invoices",
    mobile: "Invoices",
    path: "/invoices",
    icon: Files,
  },
  {
    name: "clients",
    label: "Clients",
    mobile: "Clients",
    path: "/clients",
    icon: ContactRound,
  },
  {
    name: "analytics",
    label: "Analytics",
    mobile: "Analytics",
    path: "/analytics",
    icon: ChartNoAxesCombined,
  },
  {
    name: "more",
    label: "More",
    mobile: "More",
    path: "/more",
    icon: Grid2X2,
  },
] as const;
export default function TabLayout() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  const path = usePathname();
  const { data } = useData();
  const wide = width >= 900;
  return (
    <View
      style={{ flex: 1, flexDirection: "row", backgroundColor: c.background }}
    >
      {wide && (
        <View
          style={{
            width: 248,
            borderRightWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            padding: 20,
            paddingTop: 32,
            gap: 28,
          }}
        >
          <Row>
            <BrandMark size={38} />
            <Label size={20} weight="700">
              {brand.name}
            </Label>
          </Row>
          <View
            style={{
              padding: 12,
              borderWidth: 1,
              borderColor: c.border,
              borderRadius: 18,
              gap: 8,
            }}
          >
            <Row>
              <Avatar name={data?.business?.name || "Business"} size={30} />
              <View style={{ flex: 1 }}>
                <Label size={11} weight="600">
                  {data?.business?.name || "Your business"}
                </Label>
                <Label size={10} muted>
                  Business workspace
                </Label>
              </View>
              <ChevronDown color={c.secondary} size={13} />
            </Row>
          </View>
          <View style={{ gap: 7 }}>
            <Label size={10} muted style={{ paddingLeft: 12, marginBottom: 8 }}>
              WORKSPACE
            </Label>
            {routes.map((r) => (
              <NavItem
                key={r.name}
                label={r.label}
                icon={r.icon}
                active={path === r.path}
                onPress={() => router.push(r.path)}
              />
            ))}
            <View style={{ height: 15 }} />
            <Label size={10} muted style={{ paddingLeft: 12, marginBottom: 8 }}>
              MANAGE
            </Label>
            <NavItem
              label="Payment recovery"
              icon={ArrowUpRight}
              active={false}
              onPress={() => router.push("/recovery")}
            />
            <NavItem
              label="Expenses"
              icon={Files}
              active={false}
              onPress={() => router.push("/expenses")}
            />
          </View>
          <View style={{ flex: 1 }} />
          <View
            style={{
              backgroundColor: c.primarySoft,
              borderRadius: 18,
              padding: 14,
              gap: 8,
            }}
          >
            <ShieldCheck color={c.primary} size={20} />
            <Label size={12} weight="600">
              {mockMode ? "Your demo workspace" : "Your financial workspace"}
            </Label>
            <Label size={11} muted>
              {mockMode
                ? "Explore freely. Changes are saved on this device."
                : "Clear numbers. Confident decisions."}
            </Label>
          </View>
          <NavItem
            label="Help & settings"
            icon={LifeBuoy}
            active={false}
            onPress={() => router.push("/settings")}
          />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Tabs
          tabBar={({ state, emitter, navigateToTab }) =>
            wide ? null : (
              <View
                style={{
                  backgroundColor: c.background,
                  paddingBottom: Math.max(insets.bottom, 12),
                  paddingTop: 8,
                  paddingHorizontal: 12,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    backgroundColor: c.surface,
                    borderRadius: 26,
                    borderWidth: 1,
                    borderColor: c.border,
                    paddingVertical: 10,
                    paddingHorizontal: 4,
                  }}
                >
                  {routes.map((item) => {
                    const route = state.routes.find(
                      (r) => r.name === item.name,
                    );
                    if (!route) return null;
                    const focused = state.routes[state.index].key === route.key;
                    return (
                      <Pressable
                        key={item.name}
                        accessibilityRole="tab"
                        accessibilityLabel={item.mobile}
                        accessibilityState={{ selected: focused }}
                        onPress={() => {
                          const event = emitter.emit({
                            type: "tabPress",
                            target: route.key,
                            canPreventDefault: true,
                          });
                          if (!focused && !event.defaultPrevented)
                            navigateToTab(route.key);
                        }}
                        onLongPress={() =>
                          emitter.emit({
                            type: "tabLongPress",
                            target: route.key,
                          })
                        }
                        style={({ pressed }) => ({
                          flex: 1,
                          minHeight: 66,
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 5,
                          opacity: pressed ? 0.65 : 1,
                        })}
                      >
                        <IconTile icon={item.icon} size={42} iconSize={25} />
                        <Text
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.3}
                          style={{
                            fontSize: 11,
                            lineHeight: 16,
                            fontWeight: focused ? "700" : "500",
                            color: focused ? c.primary : c.secondary,
                          }}
                        >
                          {item.mobile}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )
          }
          screenOptions={{
            headerShown: false,
            tabBarStyle: wide
              ? { display: "none" }
              : {
                  backgroundColor: c.surface,
                  borderTopColor: c.border,
                  height: 74,
                  paddingBottom: 10,
                  paddingTop: 10,
                  marginHorizontal: 16,
                  marginBottom: 14,
                  borderRadius: 25,
                  borderWidth: 1,
                  borderColor: c.border,
                  elevation: 0,
                },
            tabBarActiveTintColor: c.primary,
            tabBarInactiveTintColor: c.secondary,
            tabBarLabelStyle: { fontSize: 10, fontWeight: "600", marginTop: 3 },
          }}
        >
          {routes.map((r) => (
            <Tabs.Screen
              key={r.name}
              name={r.name}
              options={{
                title: r.mobile,
                tabBarIcon: ({ focused }) => (
                  <View
                    style={{
                      width: 43,
                      height: 31,
                      borderRadius: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "transparent",
                      transform: [{ scale: focused ? 1.08 : 0.9 }],
                      opacity: focused ? 1 : 0.8,
                    }}
                  >
                    <IconTile icon={r.icon} size={32} />
                  </View>
                ),
              }}
            />
          ))}
        </Tabs>
      </View>
    </View>
  );
}
function NavItem({
  label,
  icon: Icon,
  active,
  onPress,
}: {
  label: string;
  icon: AppIcon;
  active: boolean;
  onPress: () => void;
}) {
  const { colors: c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        paddingHorizontal: 12,
        paddingVertical: 13,
        borderRadius: 14,
        backgroundColor: active
          ? c.primarySoft
          : pressed
            ? c.raised
            : "transparent",
      })}
    >
      <IconTile icon={Icon} size={34} />
      <Label
        size={12}
        weight={active ? "600" : "400"}
        color={active ? c.primary : c.secondary}
      >
        {label}
      </Label>
    </Pressable>
  );
}

