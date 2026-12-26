import { ThemeToggle } from "../../components/Appearance";
import { SubscriptionRequiredError } from "../../services/subscriptions";
import { ConnectionTimeoutError } from "../../lib/timeout";
import { WorkspaceAccessError } from "../../lib/workspaceAccess";
import { useState } from "react";
import {
  View,
  Text,
  Linking,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { brand } from "../../constants/brand";
import { router } from "expo-router";
import {
  ArrowUpRight,
  ArrowDownLeft,
  Bell,
  Search,
  ReceiptText,
  UserRoundPlus,
  ScanLine,
  ArrowRight,
  CalendarDays,
  CircleCheck,
  Clock3,
  Wallet,
  MoveUpRight,
} from "@/src/components/icons";
import { format, startOfMonth, subMonths, parseISO } from "date-fns";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  IconButton,
  SectionHeader,
  Chips,
  ErrorState,
  Skeleton,
  EmptyState,
} from "../../components/ui";
import { BrandMark, IconTile } from "../../components/Brand";
import { RevenueChart } from "../../components/Chart";
import { InvoiceRow } from "../../components/InvoiceRow";
import { useData } from "../../hooks/useData";
import { useTheme } from "../../theme";
import {
  balance,
  collectible,
  daysLate,
  money,
  paid,
  status,
} from "../../utils/finance";
import { chartBuckets } from "../../utils/analytics";

export default function Dashboard() {
  const { data, isPending, error, refetch, isRefetching } = useData();
  const { colors: c } = useTheme();
  const { width } = useWindowDimensions();
  const [period, setPeriod] = useState("6 months");
  if (isPending)
    return (
      <Screen title="Your workspace">
        <Skeleton />
      </Screen>
    );
  if (error || !data)
    return (
      <Screen title="Your workspace">
        {error instanceof SubscriptionRequiredError ? (
          <Card>
            <Label size={24} weight="700">
              Subscription required
            </Label>
            <Label>
              Your trial or paid access has ended. Choose a subscription to
              continue using InvoiceFlow.
            </Label>
            <Button
              title="View subscriptions"
              onPress={() => router.push("/subscription")}
            />
          </Card>
        ) : (
          <ErrorState
            retry={() => void refetch()}
            message={
              error instanceof ConnectionTimeoutError ||
              error instanceof WorkspaceAccessError
                ? error.message
                : undefined
            }
          />
        )}
        {error instanceof WorkspaceAccessError && error.account && (
          <Card>
            <Label weight="700">Account needing access</Label>
            <Text selectable style={{ color: c.text }}>
              {error.account.email}
            </Text>
            <Text selectable style={{ color: c.secondary }}>
              Firebase UID: {error.account.uid}
            </Text>
            <Button
              title="Contact support"
              variant="secondary"
              onPress={() =>
                void Linking.openURL(
                  `mailto:${brand.support}?subject=InvoiceFlow%20workspace%20access&body=${encodeURIComponent(`Please enable database access for my verified account.\nEmail: ${error.account?.email}\nFirebase UID: ${error.account?.uid}`)}`,
                )
              }
            />
            <Button
              title="Account settings"
              variant="ghost"
              onPress={() => router.push("/settings")}
            />
          </Card>
        )}
      </Screen>
    );
  if (!data.business)
    return (
      <Screen title="Welcome to InvoiceFlow">
        <EmptyState
          title="Build your business workspace"
          action="Get started"
          onAction={() => router.push("/onboarding")}
        />
      </Screen>
    );
  const b = data.business;
  const currency = b.currency;
  const now = new Date();
  const month = startOfMonth(now);
  const last = startOfMonth(subMonths(now, 1));
  const payments = data.payments.filter(
    (p) =>
      data.invoices.find((i) => i.id === p.invoiceId)?.currency === currency,
  );
  const revenue = payments
    .filter((p) => parseISO(p.date) >= month)
    .reduce((s, p) => s + p.amount, 0);
  const previous = payments
    .filter((p) => parseISO(p.date) >= last && parseISO(p.date) < month)
    .reduce((s, p) => s + p.amount, 0);
  const change = previous ? ((revenue - previous) / previous) * 100 : 0;
  const invoices = data.invoices.filter(
    (i) => collectible(i) && i.currency === currency,
  );
  const outstanding = invoices.filter((i) => balance(i, data.payments) > 0);
  const overdue = outstanding.filter((i) => daysLate(i) > 0);
  const outstandingTotal = outstanding.reduce(
    (s, i) => s + balance(i, data.payments),
    0,
  );
  const overdueTotal = overdue.reduce(
    (s, i) => s + balance(i, data.payments),
    0,
  );
  const earned = invoices.filter((i) => status(i, data.payments) === "Paid");
  const paidTotal = earned.reduce((s, i) => s + paid(i, data.payments), 0);
  const billed = invoices.reduce(
    (s, i) => s + paid(i, data.payments) + balance(i, data.payments),
    0,
  );
  const collected = invoices.reduce((s, i) => s + paid(i, data.payments), 0);
  const rate = billed ? Math.round((collected / billed) * 100) : 0;
  const points = chartBuckets(period, now).map((bucket) => ({
    value: payments
      .filter((p) => p.date >= bucket.start && p.date <= bucket.end)
      .reduce((s, p) => s + p.amount, 0),
    label: bucket.label,
  }));
  const chartTotal = points.reduce((s, p) => s + p.value, 0);
  const compact = width < 600;
  const actions = [
    {
      label: "New invoice",
      detail: "Bill your next project",
      icon: ReceiptText,
      path: "/invoice/new",
      tone: "lime",
    },
    {
      label: "Add client",
      detail: "Grow your network",
      icon: UserRoundPlus,
      path: "/client/new",
      tone: "green",
    },
    {
      label: "Add expense",
      detail: "Keep costs in check",
      icon: ScanLine,
      path: "/expense/new",
      tone: "warm",
    },
  ] as const;
  return (
    <Screen title="" onRefresh={() => void refetch()} refreshing={isRefetching}>
      <Row style={{ justifyContent: "space-between", marginTop: -10 }}>
        <Row style={{ gap: 10, flexShrink: 1 }}>
          <BrandMark size={38} />
          <View>
            <Label size={17} weight="700">
              InvoiceFlow
            </Label>
            <Label size={10} muted>
              {b.name}
            </Label>
          </View>
        </Row>
        <Row style={{ gap: 8 }}>
          <IconButton
            icon={Search}
            label="Global search"
            onPress={() => router.push("/search")}
          />
          <ThemeToggle />
          <View>
            <IconButton
              icon={Bell}
              label="Notifications"
              onPress={() => router.push("/notifications")}
            />
            {data.notifications.some((n) => !n.read) && (
              <View
                style={{
                  position: "absolute",
                  right: 9,
                  top: 9,
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: c.warning,
                  borderWidth: 1,
                  borderColor: c.surface,
                }}
              />
            )}
          </View>
        </Row>
      </Row>
      <Row
        style={{
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 8,
        }}
      >
        <View style={{ gap: 3 }}>
          <Label muted size={12}>
            YOUR FINANCIAL WORKSPACE
          </Label>
          <Label size={compact ? 31 : 38} weight="600">
            Hello, {b.ownerName.split(" ")[0]}
            <Label size={compact ? 31 : 38} color={c.primary}>
              .
            </Label>
          </Label>
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: 6,
            alignItems: "center",
            paddingHorizontal: 11,
            paddingVertical: 8,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
          }}
        >
          <Label size={11} weight="500">
            {format(now, "MMM yyyy")}
          </Label>
          <CalendarDays size={13} color={c.secondary} />
        </View>
      </Row>
      <View
        style={{ flexDirection: width >= 1100 ? "row" : "column", gap: 18 }}
      >
        <View
          style={{
            flex: width >= 1100 ? 1.45 : undefined,
            backgroundColor: c.hero,
            borderRadius: 28,
            padding: compact ? 23 : 30,
            gap: compact ? 12 : 17,
            overflow: "hidden",
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: 230,
              height: 230,
              borderRadius: 115,
              borderWidth: 1,
              borderColor: c.heroLine,
              right: -110,
              top: -90,
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: 310,
              height: 310,
              borderRadius: 155,
              borderWidth: 1,
              borderColor: c.heroLine,
              right: -150,
              top: -130,
            }}
          />
          <Row style={{ justifyContent: "space-between" }}>
            <Row style={{ gap: 8 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: c.accent,
                }}
              />
              <Label color={c.heroMuted} size={12}>
                Revenue this month
              </Label>
            </Row>
            <View
              style={{
                backgroundColor: c.heroAccentSoft,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 20,
              }}
            >
              <Row style={{ gap: 4 }}>
                <MoveUpRight color={c.accent} size={12} />
                <Label color={c.accent} size={11} weight="600">
                  {change >= 0 ? "+" : ""}
                  {change.toFixed(1)}%
                </Label>
              </Row>
            </View>
          </Row>
          <Label
            size={compact ? 42 : 52}
            color={c.white}
            weight="500"
            style={{ letterSpacing: -2, lineHeight: compact ? 54 : 66 }}
          >
            {money(revenue, currency)}
          </Label>
          <Label size={11} color={c.heroMuted}>
            Payments received · compared with last month
          </Label>
          <View
            style={{
              height: 1,
              backgroundColor: c.heroLine,
              marginVertical: 3,
            }}
          />
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ gap: 5 }}>
              <Label size={11} color={c.heroMuted}>
                Still to come
              </Label>
              <Label size={compact ? 23 : 27} color={c.white} weight="500">
                {money(outstandingTotal, currency)}
              </Label>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View outstanding invoices"
              onPress={() => router.push("/invoices")}
              style={{ flexDirection: "row", gap: 9, alignItems: "center" }}
            >
              <Label size={11} color={c.heroMuted}>
                {outstanding.length} open invoices
              </Label>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: c.accent,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ArrowUpRight size={18} color={c.onAccent} />
              </View>
            </Pressable>
          </Row>
        </View>
        <Card
          style={{
            flex: width >= 1100 ? 1 : undefined,
            padding: compact ? 18 : 24,
            gap: compact ? 14 : 20,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <Row style={{ gap: 9 }}>
              <IconTile icon={CircleCheck} size={32} />
              <View>
                <Label size={13} weight="600">
                  Collection health
                </Label>
                {compact && (
                  <Label size={10} muted>
                    Billed value collected
                  </Label>
                )}
              </View>
            </Row>
            {compact && (
              <Label size={27} weight="500">
                {rate}%
              </Label>
            )}
          </Row>
          {!compact && (
            <Row style={{ alignItems: "baseline", gap: 5 }}>
              <Label size={40} weight="500">
                {rate}%
              </Label>
              <Label muted size={12}>
                of billed value collected
              </Label>
            </Row>
          )}
          <View
            style={{ height: 7, borderRadius: 6, backgroundColor: c.raised }}
          >
            <View
              style={{
                width: `${rate}%`,
                height: 7,
                borderRadius: 6,
                backgroundColor: c.primary,
              }}
            />
          </View>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ gap: 5 }}>
              <Row style={{ gap: 6 }}>
                <CircleCheck size={13} color={c.success} />
                <Label muted size={11}>
                  Paid · all time
                </Label>
              </Row>
              <Label size={17} weight="600">
                {money(paidTotal, currency)}
              </Label>
            </View>
            <View style={{ width: 1, height: 35, backgroundColor: c.border }} />
            <View style={{ gap: 5 }}>
              <Row style={{ gap: 6 }}>
                <Clock3 size={13} color={c.danger} />
                <Label muted size={11}>
                  Overdue
                </Label>
              </Row>
              <Label size={17} weight="600">
                {money(overdueTotal, currency)}
              </Label>
            </View>
          </Row>
        </Card>
      </View>
      <Row style={{ gap: compact ? 10 : 16 }}>
        {actions.map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={() => router.push(action.path)}
            style={({ pressed }) => ({
              flex: 1,
              padding: compact ? 14 : 20,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: pressed ? c.raised : c.surface,
              gap: 12,
            })}
          >
            <IconTile
              icon={action.icon}
              tone={action.tone}
              size={compact ? 40 : 46}
            />
            <View style={{ gap: 4 }}>
              <Label size={compact ? 11 : 14} weight="600">
                {action.label}
              </Label>
              {!compact && (
                <Label muted size={11}>
                  {action.detail}
                </Label>
              )}
            </View>
          </Pressable>
        ))}
      </Row>
      {overdue.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open payment recovery"
          onPress={() => router.push("/recovery")}
          style={{
            backgroundColor: c.warningSoft,
            borderRadius: 18,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <IconTile icon={Clock3} tone="warm" size={36} />
          <View style={{ flex: 1, gap: 3 }}>
            <Label size={12} weight="600">
              A little follow-up. A big difference.
            </Label>
            <Label size={11} color={c.warning}>
              {overdue.length} overdue invoices ready for a reminder
            </Label>
          </View>
          <ArrowUpRight size={20} color={c.warning} />
        </Pressable>
      )}
      <View
        style={{ flexDirection: width >= 1100 ? "row" : "column", gap: 20 }}
      >
        <Card style={{ flex: 1.3, gap: 20 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ gap: 3 }}>
              <Label size={17} weight="600">
                Money in motion
              </Label>
              <Label muted size={11}>
                Your revenue, over time
              </Label>
            </View>
            <IconTile icon={Wallet} size={35} />
          </Row>
          <Row
            style={{ justifyContent: "space-between", alignItems: "flex-end" }}
          >
            <Label size={29} weight="500">
              {money(chartTotal, currency)}
            </Label>
            <Label muted size={10}>
              RECEIVED · {currency}
            </Label>
          </Row>
          <Chips
            options={["7 days", "30 days", "3 months", "6 months", "1 year"]}
            value={period}
            onChange={setPeriod}
          />
          <RevenueChart
            values={points.map((p) => p.value)}
            labels={points.map((p) => p.label)}
            currency={currency}
          />
        </Card>
        <Card style={{ flex: 1 }}>
          <SectionHeader
            title="On your radar"
            subtitle="Open invoices, at a glance"
            action="View all"
            onAction={() => router.push("/invoices")}
          />
          {outstanding.length ? (
            outstanding
              .slice(0, 4)
              .map((i, index) => (
                <InvoiceRow
                  key={i.id}
                  invoice={i}
                  data={data}
                  balanceOnly
                  index={index}
                />
              ))
          ) : (
            <EmptyState
              title="All caught up"
              description="No outstanding payments. A good place to be."
            />
          )}
          <Button
            title="Payment recovery"
            variant="secondary"
            icon={ArrowRight}
            onPress={() => router.push("/recovery")}
          />
        </Card>
      </View>
      <Card>
        <SectionHeader
          title="The latest"
          subtitle="Small moments. Business moving forward."
        />
        {data.activities.slice(0, 3).map((a, index) => (
          <Row key={a.id}>
            <IconTile
              icon={index === 0 ? ArrowDownLeft : ReceiptText}
              size={38}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Label size={12} weight="500">
                {a.title}
              </Label>
              <Label muted size={10}>
                {format(parseISO(a.date), "dd MMM · EEEE")}
              </Label>
            </View>
            <ArrowUpRight size={15} color={c.secondary} />
          </Row>
        ))}
      </Card>
      <Row style={{ justifyContent: "center", gap: 5 }}>
        <View
          style={{
            height: 4,
            width: 4,
            borderRadius: 2,
            backgroundColor: c.primary,
          }}
        />
        <Label muted size={10}>
          A clear view. A confident next move.
        </Label>
      </Row>
    </Screen>
  );
}
