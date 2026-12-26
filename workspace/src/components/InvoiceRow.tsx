import { Pressable, View, useWindowDimensions } from "react-native";
import { ChevronRight } from "@/src/components/icons";
import { router } from "expo-router";
import { Avatar, Badge, Label, Row } from "./ui";
import type { Data, Invoice } from "../types";
import { balance, date, invoiceTotal, status, money } from "../utils/finance";
import { useTheme } from "../theme";
export function InvoiceRow({
  invoice: i,
  data,
  balanceOnly = false,
  index = 0,
  standalone = false,
}: {
  invoice: Invoice;
  data: Data;
  balanceOnly?: boolean;
  index?: number;
  standalone?: boolean;
}) {
  const { colors: c } = useTheme();
  const { width } = useWindowDimensions();
  const client = data.clients.find((x) => x.id === i.clientId);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${i.number} for ${client?.company}`}
      onPress={() => router.push(`/invoice/${i.id}`)}
      style={({ pressed }) => ({
        paddingVertical: 17,
        paddingHorizontal: standalone ? 18 : 0,
        borderRadius: standalone ? 22 : 0,
        borderWidth: standalone ? 1 : 0,
        marginBottom: standalone ? 12 : 0,
        borderBottomWidth: 1,
        borderColor: c.border,
        backgroundColor: pressed
          ? c.raised
          : standalone
            ? c.surface
            : "transparent",
      })}
    >
      <Row>
        <Avatar name={client?.company || "Client"} index={index} size={42} />
        <View style={{ flex: 1, gap: 4 }}>
          <Label weight="600" size={12}>
            {client?.company || client?.name || "Client"}
          </Label>
          <Label size={11} muted>
            {i.number}
            {width < 600 ? ` · ${date(i.dueDate, "dd MMM")}` : ""}
          </Label>
        </View>
        {width >= 600 && (
          <View style={{ width: 110, gap: 4 }}>
            <Label size={11} muted>
              Due date
            </Label>
            <Label size={12}>{date(i.dueDate, "dd MMM yyyy")}</Label>
          </View>
        )}
        <View style={{ alignItems: "flex-end", gap: 6, minWidth: 90 }}>
          <Label size={15} weight="600">
            {money(
              balanceOnly ? balance(i, data.payments) : invoiceTotal(i),
              i.currency,
            )}
          </Label>
          <Badge status={status(i, data.payments)} />
        </View>
        {width > 600 && <ChevronRight color={c.secondary} size={16} />}
      </Row>
    </Pressable>
  );
}
