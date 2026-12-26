import { toCSV } from "../utils/csv";
import { Platform, Share } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as MailComposer from "expo-mail-composer";
import { File, Paths } from "expo-file-system";
import type { Data, Invoice } from "../types";
import { invoiceHTML } from "../utils/invoiceHTML";
import { requireSupabase } from "../lib/supabase";
import { mockMode } from "../constants/brand";
export async function createPDF(i: Invoice, data: Data) {
  return Print.printToFileAsync({ html: invoiceHTML(i, data), base64: false });
}
export async function shareInvoice(i: Invoice, data: Data) {
  if (Platform.OS === "web") {
    const popup = window.open("", "_blank", "width=900,height=1000");
    if (!popup) throw new Error("Allow popups to open your printable invoice.");
    popup.addEventListener(
      "load",
      () => {
        popup.focus();
        popup.print();
      },
      { once: true },
    );
    popup.document.open();
    popup.document.write(invoiceHTML(i, data));
    popup.document.close();
    return;
  }
  const pdf = await createPDF(i, data);
  await Sharing.shareAsync(pdf.uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: i.number,
  });
}
export interface EmailDraft {
  recipient: string;
  subject: string;
  message: string;
  invoice: Invoice;
  data: Data;
}
export interface EmailProvider {
  send: (draft: EmailDraft) => Promise<"composed" | "sent" | "cancelled">;
}
export const emailService: EmailProvider = {
  async send(draft) {
    if (Platform.OS !== "web" && (await MailComposer.isAvailableAsync())) {
      const pdf = await createPDF(draft.invoice, draft.data);
      const result = await MailComposer.composeAsync({
        recipients: [draft.recipient],
        subject: draft.subject,
        body: draft.message,
        attachments: [pdf.uri],
      });
      return result.status === MailComposer.MailComposerStatus.SENT
        ? "sent"
        : result.status === MailComposer.MailComposerStatus.CANCELLED
          ? "cancelled"
          : "composed";
    }
    if (!mockMode) {
      const { data, error } = await requireSupabase().functions.invoke(
        process.env.EXPO_PUBLIC_EMAIL_FUNCTION || "send-invoice",
        {
          body: {
            recipient: draft.recipient,
            subject: draft.subject,
            message: draft.message,
            invoiceId: draft.invoice.id,
          },
        },
      );
      if (error || !data?.sent)
        throw new Error(
          "Email delivery is not configured. Use PDF sharing or configure the email function.",
        );
      return "sent";
    }
    throw new Error(
      "Use a mobile device with a mail account to attach a PDF, or configure server email delivery. You can also download the PDF and email it manually.",
    );
  },
};
export async function exportCSV(name: string, rows: Record<string, unknown>[]) {
  const csv = toCSV(rows);
  if (Platform.OS === "web") {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, `${name}.csv`);
  file.write(csv);
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: `Export ${name}`,
    });
  else await Share.share({ message: csv });
}
