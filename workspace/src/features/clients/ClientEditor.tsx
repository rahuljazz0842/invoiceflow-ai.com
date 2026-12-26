import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router, useLocalSearchParams } from "expo-router";
import {
  Screen,
  Card,
  Input,
  Button,
  Skeleton,
  EmptyState,
} from "../../components/ui";
import { useData, useAction } from "../../hooks/useData";
import { saveEntity } from "../../services/repository";
import { uid } from "../../utils/finance";
import type { Client } from "../../types";
const schema = z.object({
  name: z.string().min(2, "Enter a full name"),
  company: z.string().min(2, "Enter a company name"),
  email: z.email("Enter a valid email"),
  phone: z.string(),
  address: z.string(),
  country: z.string().min(2, "Enter a country"),
  taxNumber: z.string(),
  notes: z.string(),
});
type Form = z.infer<typeof schema>;
export default function ClientEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending } = useData();
  if (isPending)
    return (
      <Screen title="Client">
        <Skeleton />
      </Screen>
    );
  if (!data?.business)
    return (
      <Screen title="Client" back>
        <EmptyState title="Set up your business first" />
      </Screen>
    );
  return (
    <Editor
      businessId={data.business.id}
      client={data.clients.find((c) => c.id === id)}
    />
  );
}
function Editor({
  businessId,
  client,
}: {
  businessId: string;
  client?: Client;
}) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: client || {
      name: "",
      company: "",
      email: "",
      phone: "",
      address: "",
      country: "India",
      taxNumber: "",
      notes: "",
    },
  });
  const save = useAction(
    (v: Form) =>
      saveEntity("clients", { ...v, id: client?.id || uid(), businessId }),
    "Client saved",
    () => router.back(),
  );
  const fields: [keyof Form, string][] = [
    ["name", "Full name"],
    ["company", "Company"],
    ["email", "Email"],
    ["phone", "Phone"],
    ["address", "Billing address"],
    ["country", "Country"],
    ["taxNumber", "Tax / VAT / GST number"],
    ["notes", "Notes"],
  ];
  return (
    <Screen
      title={client ? "Edit client" : "Add client"}
      subtitle="Keep the important details in one place."
      back
    >
      <Card>
        {fields.map(([name, label]) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <Input
                label={label}
                value={field.value}
                onChangeText={field.onChange}
                autoCapitalize={name === "email" ? "none" : "sentences"}
                keyboardType={name === "email" ? "email-address" : "default"}
                multiline={name === "notes" || name === "address"}
                error={errors[name]?.message}
              />
            )}
          />
        ))}
        <Button
          title="Save client"
          loading={save.isPending}
          onPress={() => void handleSubmit((v) => save.mutate(v))()}
        />
      </Card>
    </Screen>
  );
}
