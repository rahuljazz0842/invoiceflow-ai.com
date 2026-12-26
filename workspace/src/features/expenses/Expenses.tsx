import { useState } from "react";
import { View, Pressable, FlatList } from "react-native";
import { router } from "expo-router";
import { Plus, Receipt } from "@/src/components/icons";
import { startOfMonth, parseISO } from "date-fns";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  SearchInput,
  Skeleton,
  EmptyState,
  ErrorState,
  SectionHeader,
} from "../../components/ui";
import { useData } from "../../hooks/useData";
import { useTheme } from "../../theme";
import { date, money } from "../../utils/finance";
import { exportCSV } from "../../services/documents";
import { usePreferences } from "../../store/preferences";
export default function Expenses() {
  const { data, isPending, error, refetch } = useData();
  const [search, setSearch] = useState("");
  const { colors: c } = useTheme();
  const notify = usePreferences((s) => s.notify);
  const list =
    data?.expenses
      .filter((e) =>
        `${e.title} ${e.vendor} ${e.category}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      )
      .sort((a, b) => b.date.localeCompare(a.date)) || [];
  const currency = data?.business?.currency;
  const month = startOfMonth(new Date());
  const breakdown = Object.entries(
    (data?.expenses || []).reduce<Record<string, number>>(
      (acc, e) => ({ ...acc, [e.category]: (acc[e.category] || 0) + e.amount }),
      {},
    ),
  );
  const total = data?.expenses.reduce((s, e) => s + e.amount, 0) || 0;
  return (
    <Screen
      title="Expenses"
      subtitle="Understand the cost of doing great work."
      back
      action={
        <Button
          title="Add expense"
          icon={Plus}
          onPress={() => router.push("/expense/new")}
        />
      }
    >
      <Row style={{ flexWrap: "wrap" }}>
        <Card style={{ flex: 1, minWidth: 140 }}>
          <Label muted size={12}>
            Total expenses
          </Label>
          <Label size={28} weight="600">
            {money(total, currency)}
          </Label>
        </Card>
        <Card style={{ flex: 1, minWidth: 140 }}>
          <Label muted size={12}>
            This month
          </Label>
          <Label size={28} weight="600">
            {money(
              data?.expenses
                .filter((e) => parseISO(e.date) >= month)
                .reduce((s, e) => s + e.amount, 0) || 0,
              currency,
            )}
          </Label>
        </Card>
      </Row>
      <Card>
        <SectionHeader title="By category" />
        {breakdown.map(([name, value]) => (
          <View key={name} style={{ gap: 7 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Label size={12}>{name}</Label>
              <Label size={12} weight="600">
                {money(value, currency)}
              </Label>
            </Row>
            <View
              style={{ height: 5, borderRadius: 5, backgroundColor: c.raised }}
            >
              <View
                style={{
                  height: 5,
                  borderRadius: 5,
                  width: `${total ? (value / total) * 100 : 0}%`,
                  backgroundColor: c.primary,
                }}
              />
            </View>
          </View>
        ))}
      </Card>
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search expenses…"
      />
      {isPending ? (
        <Skeleton />
      ) : error ? (
        <ErrorState retry={() => void refetch()} />
      ) : (
        <Card>
          <SectionHeader
            title="Expense history"
            action="Export CSV"
            onAction={() =>
              void exportCSV(
                "expenses",
                list.map((e) => ({ ...e })),
              ).catch(() => notify("Unable to export expenses."))
            }
          />
          {list.length ? (
            <FlatList
              scrollEnabled={false}
              data={list}
              keyExtractor={(e) => e.id}
              renderItem={({ item: e }) => (
                <Pressable
                  onPress={() => router.push(`/expense/${e.id}`)}
                  style={{
                    paddingVertical: 15,
                    borderBottomWidth: 1,
                    borderColor: c.border,
                  }}
                >
                  <Row>
                    <View
                      style={{
                        backgroundColor: c.primarySoft,
                        padding: 10,
                        borderRadius: 12,
                      }}
                    >
                      <Receipt size={18} color={c.primary} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Label weight="600">{e.title}</Label>
                      <Label muted size={11}>
                        {e.category} · {date(e.date, "dd MMM")}
                      </Label>
                    </View>
                    <Label weight="600">{money(e.amount, currency)}</Label>
                  </Row>
                </Pressable>
              )}
            />
          ) : (
            <EmptyState
              title="No expenses yet"
              description="Track your first business expense."
              action="Add expense"
              onAction={() => router.push("/expense/new")}
            />
          )}
        </Card>
      )}
    </Screen>
  );
}
