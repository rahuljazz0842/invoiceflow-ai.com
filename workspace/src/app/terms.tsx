import { Screen, Card, Label, SectionHeader } from "../components/ui";
import { legalSections } from "../constants/legal";
export default function Terms() {
  return (
    <Screen
      title="Terms & conditions"
      subtitle="Effective 1 November 2026"
      back
    >
      {legalSections.map((section) => (
        <Card key={section.title}>
          <SectionHeader title={section.title} />
          <Label>{section.text}</Label>
        </Card>
      ))}
    </Screen>
  );
}
