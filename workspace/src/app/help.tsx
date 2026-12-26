import Constants from "expo-constants";
import { router } from "expo-router";
import { Screen, Card, Label, SectionHeader, Button } from "../components/ui";
import { Linking } from "react-native";
import { brand } from "../constants/brand";
export default function Help() {
  return (
    <Screen
      title="Help & information"
      subtitle={`InvoiceFlow · v${Constants.expoConfig?.version || "1.0.2"}`}
      back
    >
      <Card>
        <SectionHeader title="Getting started" />
        <Label>
          Create a client, add an invoice and save it as sent when ready. Open
          the invoice to share a PDF, compose an email or record a payment.
          Payments automatically reduce the outstanding balance.
        </Label>
        <Label>
          Recovery groups unpaid invoices by due date. Reminder templates can be
          customized in Reminder settings. Automatic delivery is available only
          when enabled for your workspace.
        </Label>

        <Button
          title="Contact support"
          variant="secondary"
          onPress={() => void Linking.openURL(`mailto:${brand.support}`)}
        />
      </Card>
      <Card>
        <SectionHeader title="How do I track expenses?" />
        <Label>
          Choose Add expense on Home. Enter the amount, select a category and
          attach a receipt if you have one. Open Analytics to compare expenses
          with revenue for the selected period.
        </Label>
      </Card>
      <Card>
        <SectionHeader title="Privacy" />
        <Button
          title="Read privacy policy"
          variant="secondary"
          onPress={() => router.push("/privacy")}
        />
        <Button
          title="Delete account"
          variant="ghost"
          onPress={() => router.push("/delete-account")}
        />
        <Label>
          Demo mode stores business records on this device. Connected mode
          stores records in your configured Supabase project. Authentication
          tokens use secure device storage on native platforms. Subscription
          payments are handled by the purchasing provider. InvoiceFlow does not
          store full card details.
        </Label>
        <Label>
          Firebase provides authentication and Supabase stores connected
          records. RevenueCat verifies subscription access. Contact support with
          privacy or data requests.
        </Label>
      </Card>
      <Card>
        <SectionHeader title="Terms & license" />
        <Button
          title="Read terms & conditions"
          variant="secondary"
          onPress={() => router.push("/terms")}
        />
      </Card>
    </Screen>
  );
}
