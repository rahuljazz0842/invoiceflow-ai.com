import { Linking } from "react-native";
import { Screen, Card, Label, SectionHeader, Button } from "../components/ui";
import { privacySections, publicLegalUrl } from "../constants/privacy";
export default function Privacy() {
  return (
    <Screen
      title="Privacy policy"
      subtitle="InvoiceFlow · Effective 1 November 2026"
      back
    >
      {privacySections.map((section) => (
        <Card key={section.title}>
          <SectionHeader title={section.title} />
          <Label>{section.text}</Label>
        </Card>
      ))}
      <Card>
        <Button
          title="Open public privacy policy"
          variant="secondary"
          onPress={() => void Linking.openURL(`${publicLegalUrl}/privacy/`)}
        />
        <Button
          title="Request account deletion on the web"
          variant="ghost"
          onPress={() =>
            void Linking.openURL(`${publicLegalUrl}/delete-account/`)
          }
        />
      </Card>
    </Screen>
  );
}
