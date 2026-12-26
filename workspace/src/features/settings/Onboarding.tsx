import { useState } from "react";
import { View, Image } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import {
  Screen,
  Card,
  Label,
  Input,
  Select,
  Button,
  Row,
} from "../../components/ui";
import { defaultBusiness } from "../../services/demo";
import { saveBusiness } from "../../services/repository";
import { useData, useAction } from "../../hooks/useData";
import { currencies } from "../../constants/brand";
import { useTheme } from "../../theme";
import { usePreferences } from "../../store/preferences";
import type { Currency } from "../../types";
export default function Onboarding() {
  const { data } = useData();
  const [b, setB] = useState(
    () =>
      data?.business || {
        ...defaultBusiness(),
        name: "",
        ownerName: "",
        address: "",
        phone: "",
        email: "",
        website: "",
      },
  );
  const [step, setStep] = useState(0);
  const notify = usePreferences((s) => s.notify);
  const { colors: c } = useTheme();
  const save = useAction(saveBusiness, "Your business is ready", () =>
    router.replace("/"),
  );
  const update = (key: keyof typeof b, value: string) =>
    setB({ ...b, [key]: value });
  const titles = [
    "Your business, your way",
    "What kind of work do you do?",
    "Where are you based?",
    "Choose your currency",
    "The little details",
    "Make it yours",
  ];
  const upload = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled) {
        const a = result.assets[0];
        if ((a.fileSize || 0) > 500000) {
          notify("Choose a logo smaller than 500 KB.");
          return;
        }
        update("logo", `data:${a.mimeType || "image/jpeg"};base64,${a.base64}`);
      }
    } catch {
      notify("Unable to open your photo library. Check photo permissions.");
    }
  };
  return (
    <Screen title="Set up your workspace" subtitle={`Step ${step + 1} of 6`}>
      <View
        style={{ maxWidth: 620, width: "100%", alignSelf: "center", gap: 24 }}
      >
        <Row>
          {titles.map((_, i) => (
            <View
              key={i}
              style={{
                height: 4,
                flex: 1,
                borderRadius: 2,
                backgroundColor: i <= step ? c.primary : c.border,
              }}
            />
          ))}
        </Row>
        <Card>
          <Label size={25} weight="700">
            {titles[step]}
          </Label>
          {step === 0 && (
            <>
              <Input
                label="Business name"
                value={b.name}
                onChangeText={(s) => update("name", s)}
              />
              <Input
                label="Your full name"
                value={b.ownerName}
                onChangeText={(s) => update("ownerName", s)}
              />
            </>
          )}
          {step === 1 && (
            <Select
              label="Business type"
              value={b.type}
              onChange={(s) => update("type", s)}
              options={[
                "Freelancer",
                "Agency",
                "Consultant",
                "Small business",
                "Contractor",
                "Other",
              ]}
            />
          )}
          {step === 2 && (
            <Input
              label="Country"
              value={b.country}
              onChangeText={(s) => update("country", s)}
            />
          )}
          {step === 3 && (
            <>
              <Select
                label="Default currency"
                value={b.currency}
                onChange={(s) => setB({ ...b, currency: s as Currency })}
                options={currencies}
              />
              <Label muted size={12}>
                Invoices can use any supported currency. Dashboard totals show
                your default currency without combining different currencies.
              </Label>
            </>
          )}
          {step === 4 && (
            <>
              {(["address", "phone", "email", "website"] as const).map(
                (key) => (
                  <Input
                    key={key}
                    label={key[0].toUpperCase() + key.slice(1)}
                    value={b[key]}
                    onChangeText={(s) => update(key, s)}
                  />
                ),
              )}
            </>
          )}
          {step === 5 && (
            <>
              <Label muted>
                Upload your business logo. You can also do this later in
                settings.
              </Label>
              {b.logo && (
                <Image
                  source={{ uri: b.logo }}
                  style={{ width: 120, height: 100, resizeMode: "contain" }}
                />
              )}
              <Button
                title="Choose logo"
                variant="secondary"
                onPress={() => void upload()}
              />
            </>
          )}
          <Row style={{ justifyContent: "space-between" }}>
            <Button
              title={step ? "Back" : "Cancel"}
              variant="ghost"
              onPress={() => (step ? setStep(step - 1) : router.replace("/"))}
            />
            <Button
              title={step === 5 ? "Open my workspace" : "Continue"}
              loading={save.isPending}
              onPress={() => {
                if (
                  step === 0 &&
                  (b.name.trim().length < 2 || b.ownerName.trim().length < 2)
                ) {
                  notify("Enter your business name and your full name.");
                  return;
                }
                if (step === 2 && b.country.trim().length < 2) {
                  notify("Enter your country.");
                  return;
                }
                if (
                  step === 4 &&
                  b.email &&
                  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)
                ) {
                  notify("Enter a valid business email.");
                  return;
                }
                if (step === 5) save.mutate(b);
                else setStep(step + 1);
              }}
            />
          </Row>
        </Card>
      </View>
    </Screen>
  );
}
