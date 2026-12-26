import { useState } from "react";
import { Switch, View, Pressable } from "react-native";
import { Pencil } from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Row,
  Button,
  Input,
  Modal,
  SectionHeader,
  Skeleton,
} from "../../components/ui";
import { useData, useAction } from "../../hooks/useData";
import { saveEntity } from "../../services/repository";
import type { ReminderTemplate } from "../../types";
import { useTheme } from "../../theme";
export default function ReminderSettings() {
  const { data, isPending } = useData();
  const { colors: c } = useTheme();
  const [template, setTemplate] = useState<ReminderTemplate | null>(null);
  const save = useAction(
    (v: ReminderTemplate) => saveEntity("templates", v),
    "Template saved",
    () => setTemplate(null),
  );
  const rule = useAction(
    (v: NonNullable<typeof data>["rules"][number]) => saveEntity("rules", v),
    "Schedule updated",
  );
  return (
    <Screen
      title="Reminder settings"
      subtitle="Follow-ups that sound like you."
      back
    >
      {isPending ? (
        <Skeleton />
      ) : (
        <>
          <Card>
            <SectionHeader title="Reminder schedule" />
            <Label muted size={12}>
              These rules are saved for your server scheduler. Automated sending
              starts only after you configure the email worker described in
              SETUP.md.
            </Label>
            {data?.rules.map((r) => (
              <Row key={r.id} style={{ justifyContent: "space-between" }}>
                <Label>
                  {r.days < 0
                    ? `${-r.days} days before due date`
                    : r.days === 0
                      ? "On the due date"
                      : `${r.days} days overdue`}
                </Label>
                <Switch
                  accessibilityLabel={`Enable reminder ${r.days} days from due date`}
                  value={r.enabled}
                  onValueChange={(enabled) => rule.mutate({ ...r, enabled })}
                  trackColor={{ true: c.primary, false: c.border }}
                />
              </Row>
            ))}
          </Card>
          <Card>
            <SectionHeader title="Message templates" />
            {data?.templates.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setTemplate(t)}
                style={{
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderColor: c.border,
                }}
              >
                <Row style={{ justifyContent: "space-between" }}>
                  <View style={{ gap: 4, flex: 1 }}>
                    <Label weight="600">{t.name}</Label>
                    <Label muted size={12}>
                      {t.subject}
                    </Label>
                  </View>
                  <Pencil color={c.secondary} size={16} />
                </Row>
              </Pressable>
            ))}
          </Card>
          <Label muted size={12}>
            Variables:{" "}
            {
              "{{client_name}}, {{business_name}}, {{invoice_number}}, {{amount}}, {{due_date}}, {{days_overdue}}"
            }
          </Label>
        </>
      )}
      <Modal
        title="Edit template"
        visible={Boolean(template)}
        onClose={() => setTemplate(null)}
      >
        {template && (
          <>
            <Input
              label="Template name"
              value={template.name}
              onChangeText={(name) => setTemplate({ ...template, name })}
            />
            <Input
              label="Subject"
              value={template.subject}
              onChangeText={(subject) => setTemplate({ ...template, subject })}
            />
            <Input
              label="Message"
              multiline
              value={template.body}
              onChangeText={(body) => setTemplate({ ...template, body })}
            />
            <Button
              title="Save template"
              disabled={
                !template.name.trim() ||
                !template.subject.trim() ||
                !template.body.trim()
              }
              loading={save.isPending}
              onPress={() => save.mutate(template)}
            />
          </>
        )}
      </Modal>
    </Screen>
  );
}
