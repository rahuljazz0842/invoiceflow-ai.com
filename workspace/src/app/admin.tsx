import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  ShieldCheck,
  Bell,
  History,
  Plus,
  CheckSquare,
  Square,
} from "@/src/components/icons";
import {
  Screen,
  Card,
  Label,
  Button,
  Input,
  Row,
  Modal,
  Chips,
  Skeleton,
} from "../components/ui";
import { IconTile } from "../components/Brand";
import {
  adminRequest,
  adminProfile,
  allowed,
  permissionLabels,
  type AdminUser,
} from "../services/admin";
import { queryClient } from "../lib/query";
import { uid } from "../utils/finance";
import { useTheme } from "../theme";
import { firebaseAuth } from "../lib/firebase";
import { confirmIdentity, usesGoogleOnly } from "../lib/googleLogin";
import { authErrorMessage } from "../utils/authError";
export default function AdminPanel() {
  const { colors: c } = useTheme();
  const profile = useQuery({
    queryKey: ["admin-profile"],
    queryFn: adminProfile,
    retry: false,
  });
  const admin = profile.data?.admin;
  const [pendingAction, setPendingAction] = useState<{
    body: Record<string, unknown>;
    success: string;
  } | null>(null);
  const [confirmationPassword, setConfirmationPassword] = useState("");
  const [tab, setTab] = useState("Users"),
    [search, setSearch] = useState(""),
    [term, setTerm] = useState(""),
    [pageToken, setPageToken] = useState<string | undefined>();
  const [selected, setSelected] = useState<string[]>([]),
    [target, setTarget] = useState<AdminUser | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [days, setDays] = useState("30"),
    [reason, setReason] = useState(""),
    [permissions, setPermissions] = useState<string[]>([]);
  const [newUser, setNewUser] = useState(false),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [audience, setAudience] = useState("Selected users");
  const users = useQuery({
    queryKey: ["admin-users", term, pageToken],
    queryFn: () =>
      adminRequest<{ users: AdminUser[]; nextPageToken?: string }>({
        action: "users",
        search: term,
        pageToken,
      }),
    enabled: allowed(admin, "users.read"),
    retry: false,
  });
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () =>
      adminRequest<{
        total: number;
        trial: number;
        paid: number;
        blocked: number;
      }>({ action: "stats" }),
    enabled: allowed(admin, "users.read"),
    retry: false,
  });
  const audit = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () =>
      adminRequest<{
        events: {
          id: string;
          action: string;
          target_uid: string;
          outcome: string;
          created_at: string;
        }[];
      }>({ action: "audit" }),
    enabled: tab === "History" && allowed(admin, "audit.read"),
    retry: false,
  });
  const campaigns = useQuery({
    queryKey: ["admin-campaigns"],
    queryFn: () =>
      adminRequest<{
        campaigns: {
          id: string;
          title: string;
          status: string;
          created_at: string;
        }[];
      }>({ action: "campaigns" }),
    enabled: tab === "Notifications" && allowed(admin, "notifications.send"),
    retry: false,
  });
  const [priceCurrency, setPriceCurrency] = useState("INR");
  const [monthlyPrice, setMonthlyPrice] = useState<string | null>(null);
  const [yearlyPrice, setYearlyPrice] = useState<string | null>(null);
  const [trialDays, setTrialDays] = useState<string | null>(null);
  const pricing = useQuery({
    queryKey: ["admin-pricing"],
    queryFn: () =>
      adminRequest<{
        trialDays: number;
        plans: {
          id: string;
          currency: string;
          amount: number;
          months: number;
        }[];
      }>({ action: "pricing" }),
    enabled: admin?.role === "super" && tab === "Pricing",
    retry: false,
  });
  const currentMonthly = pricing.data?.plans.find(
    (p) => p.currency === priceCurrency && p.months === 1,
  );
  const currentYearly = pricing.data?.plans.find(
    (p) => p.currency === priceCurrency && p.months === 12,
  );
  async function run(body: Record<string, unknown>, success: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const token = await firebaseAuth.currentUser?.getIdTokenResult();
      if (
        !token ||
        Date.now() / 1000 - Number(token.claims.auth_time || 0) > 900
      ) {
        setPendingAction({ body, success });
        return;
      }
      const result = await adminRequest<{
        message?: string;
        campaignId?: string;
        queued?: number;
        accepted?: number;
        failed?: number;
        recipients?: number;
      }>({ ...body, requestId: uid() });
      const detail = result.campaignId
        ? ` Saved to ${result.recipients} inboxes.`
        : "";
      setMessage((result.message || success) + detail);
      setTarget(null);
      setNewUser(false);
      setPassword("");
      await Promise.all(
        [
          "admin-users",
          "admin-stats",
          "admin-audit",
          "admin-campaigns",
          "admin-pricing",
          "subscription",
        ].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
    } catch (e) {
      if ((e as { code?: string })?.code === "ADMIN_REAUTH_REQUIRED") {
        setPendingAction({ body, success });
        return;
      }
      Alert.alert(
        "Could not complete",
        e instanceof Error ? e.message : "Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  function confirm(title: string, detail: string, action: () => void) {
    Alert.alert(title, detail, [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm", style: "destructive", onPress: action },
    ]);
  }
  const open = (user: AdminUser) => {
    setTarget(user);
    setPermissions(user.admin?.permissions || []);
    setReason("");
  };
  async function confirmPassword() {
    if (busy || !pendingAction) return;
    setBusy(true);
    const action = pendingAction;
    try {
      const user = firebaseAuth.currentUser;
      if (!user?.email) throw Error("Sign in again.");
      await confirmIdentity(user, confirmationPassword);
      await user.getIdToken(true);
      setPendingAction(null);
      setConfirmationPassword("");
      setBusy(false);
      await run(action.body, action.success);
    } catch (error) {
      Alert.alert("Please try again", authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen
      title="Admin panel"
      subtitle={
        admin?.role === "super" ? "Super administrator" : "Administrator"
      }
      back
    >
      {profile.isPending ? (
        <Skeleton />
      ) : !admin ? (
        <Card>
          <Label>
            {profile.error instanceof Error
              ? profile.error.message
              : "You do not have administrator access."}
          </Label>
          <Button
            title="Check access again"
            onPress={() => void profile.refetch()}
          />
        </Card>
      ) : (
        <>
          <Card>
            <Row>
              <IconTile icon={ShieldCheck} size={50} />
              <View style={{ flex: 1 }}>
                <Label size={22} weight="700">
                  Control center
                </Label>
                <Label muted>Manage access, your team and announcements.</Label>
              </View>
            </Row>
            {stats.data && (
              <Row>
                {[
                  ["Accounts", stats.data.total],
                  ["Paid", stats.data.paid],
                  ["Trial", stats.data.trial],
                  ["Blocked", stats.data.blocked],
                ].map(([label, value]) => (
                  <View key={String(label)} style={{ flex: 1 }}>
                    <Label size={22} weight="700">
                      {value}
                    </Label>
                    <Label muted size={11}>
                      {label}
                    </Label>
                  </View>
                ))}
              </Row>
            )}
            <Chips
              options={[
                "Users",
                ...(admin.role === "super" ? ["Pricing"] : []),
                ...(allowed(admin, "notifications.send")
                  ? ["Notifications"]
                  : []),
                ...(allowed(admin, "audit.read") ? ["History"] : []),
              ]}
              value={tab}
              onChange={setTab}
            />
          </Card>
          {Boolean(message) && (
            <Card>
              <Label>{message}</Label>
            </Card>
          )}
          {tab === "Pricing" && admin.role === "super" && (
            <Card>
              <Label size={22} weight="700">
                Membership prices
              </Label>
              <Label muted>
                These shared catalogue prices apply to new purchases in the
                direct-payment edition. Your Play edition provides account
                access. Existing subscription mandates retain their agreed
                price.
              </Label>
              <Button
                title="Refresh prices"
                variant="secondary"
                disabled={busy}
                onPress={() => {
                  setMonthlyPrice(null);
                  setYearlyPrice(null);
                  setTrialDays(null);
                  void pricing.refetch();
                }}
              />
              <Chips
                options={["INR", "USD", "EUR"]}
                value={priceCurrency}
                onChange={(value) => {
                  setPriceCurrency(value);
                  setMonthlyPrice(null);
                  setYearlyPrice(null);
                }}
              />
              {pricing.isPending ? (
                <Skeleton />
              ) : pricing.error ? (
                <>
                  <Label>{pricing.error.message}</Label>
                  <Button
                    title="Reload prices"
                    onPress={() => void pricing.refetch()}
                  />
                </>
              ) : (
                <>
                  <Input
                    label="Free trial length (days)"
                    keyboardType="number-pad"
                    value={trialDays ?? String(pricing.data?.trialDays ?? "")}
                    onChangeText={setTrialDays}
                  />
                  <Label muted>
                    Applies when a new trial starts. Enter 0 to disable new
                    trials.
                  </Label>
                  <Button
                    title="Save trial length"
                    disabled={
                      busy ||
                      trialDays === null ||
                      !/^\d{1,3}$/.test(trialDays.trim()) ||
                      Number(trialDays) > 365
                    }
                    onPress={() =>
                      confirm(
                        "Update trial length?",
                        `New accounts will receive ${Number(trialDays)} days of trial access.`,
                        () =>
                          void run(
                            {
                              action: "save_trial",
                              trialDays: Number(trialDays),
                            },
                            "Trial length saved.",
                          ),
                      )
                    }
                  />
                  <Input
                    label="Monthly price"
                    keyboardType="decimal-pad"
                    value={
                      monthlyPrice ??
                      (currentMonthly
                        ? (currentMonthly.amount / 100).toFixed(2)
                        : "")
                    }
                    onChangeText={setMonthlyPrice}
                  />
                  <Input
                    label="Yearly price"
                    keyboardType="decimal-pad"
                    value={
                      yearlyPrice ??
                      (currentYearly
                        ? (currentYearly.amount / 100).toFixed(2)
                        : "")
                    }
                    onChangeText={setYearlyPrice}
                  />
                  <Button
                    title="Save prices"
                    loading={busy}
                    disabled={!currentMonthly || !currentYearly}
                    onPress={() =>
                      confirm(
                        "Update membership prices?",
                        "The new prices apply to new direct purchases. Existing mandates keep their agreed prices.",
                        () =>
                          void run(
                            {
                              action: "save_pricing",
                              currency: priceCurrency,
                              monthly:
                                monthlyPrice ??
                                (currentMonthly!.amount / 100).toFixed(2),
                              yearly:
                                yearlyPrice ??
                                (currentYearly!.amount / 100).toFixed(2),
                            },
                            "Prices saved.",
                          ),
                      )
                    }
                  />
                </>
              )}
            </Card>
          )}
          {tab === "Users" && (
            <>
              {allowed(admin, "users.create") && (
                <Button
                  title="Add user"
                  icon={Plus}
                  onPress={() => setNewUser(true)}
                />
              )}
              {allowed(admin, "users.read") ? (
                <>
                  <Card>
                    <Input
                      label="Find a user"
                      placeholder="Exact email, or a name on this page"
                      value={search}
                      onChangeText={setSearch}
                      autoCapitalize="none"
                    />
                    <Button
                      title="Search"
                      onPress={() => {
                        setPageToken(undefined);
                        setTerm(search.trim());
                      }}
                    />
                    <Label muted size={12}>
                      {selected.length} users selected for notifications
                    </Label>
                  </Card>
                  {users.isPending ? (
                    <Skeleton />
                  ) : users.error ? (
                    <Card>
                      <Label>{users.error.message}</Label>
                      <Button
                        title="Retry"
                        onPress={() => void users.refetch()}
                      />
                    </Card>
                  ) : (
                    users.data?.users.map((user) => (
                      <Card key={user.uid}>
                        <Row>
                          {allowed(admin, "notifications.send") && (
                            <Pressable
                              accessibilityRole="checkbox"
                              accessibilityState={{
                                checked: selected.includes(user.uid),
                              }}
                              accessibilityLabel={`Select ${user.email}`}
                              onPress={() =>
                                setSelected((s) =>
                                  s.includes(user.uid)
                                    ? s.filter((id) => id !== user.uid)
                                    : s.length < 50
                                      ? [...s, user.uid]
                                      : s,
                                )
                              }
                            >
                              {selected.includes(user.uid) ? (
                                <CheckSquare color={c.primary} size={27} />
                              ) : (
                                <Square color={c.secondary} size={27} />
                              )}
                            </Pressable>
                          )}
                          <View style={{ flex: 1 }}>
                            <Label weight="700">
                              {user.name || user.email}
                            </Label>
                            <Label size={12}>{user.email}</Label>
                            <Label muted size={12}>
                              {user.disabled
                                ? "Disabled"
                                : user.admin?.enabled
                                  ? user.admin.role === "super"
                                    ? "Super admin"
                                    : "Sub-admin"
                                  : user.override?.blocked
                                    ? "Access revoked"
                                    : user.override?.granted_until &&
                                        Date.parse(
                                          user.override.granted_until,
                                        ) > users.dataUpdatedAt
                                      ? "Admin-granted access"
                                      : user.subscription?.paid_until &&
                                          user.subscription.paid_environment ===
                                            "live" &&
                                          Date.parse(
                                            user.subscription.paid_until,
                                          ) > users.dataUpdatedAt
                                        ? "Paid membership"
                                        : user.subscription?.trial_ends_at &&
                                            Date.parse(
                                              user.subscription.trial_ends_at,
                                            ) > users.dataUpdatedAt
                                          ? "Free trial"
                                          : "No active access"}{" "}
                              ·{" "}
                              {user.verified
                                ? "Email verified"
                                : "Verification pending"}
                            </Label>
                          </View>
                        </Row>
                        <Button
                          title="Manage user"
                          variant="secondary"
                          onPress={() => open(user)}
                        />
                      </Card>
                    ))
                  )}
                  {!users.isPending && !users.data?.users.length && (
                    <Card>
                      <Label>No users found on this page.</Label>
                    </Card>
                  )}
                  {users.data?.nextPageToken && (
                    <Button
                      title="Next page"
                      variant="secondary"
                      onPress={() => setPageToken(users.data!.nextPageToken)}
                    />
                  )}
                  {pageToken && (
                    <Button
                      title="First page"
                      variant="ghost"
                      onPress={() => setPageToken(undefined)}
                    />
                  )}
                </>
              ) : (
                <Card>
                  <Label>
                    Your role does not include viewing the user directory.
                  </Label>
                </Card>
              )}
            </>
          )}
          {tab === "Notifications" && allowed(admin, "notifications.send") && (
            <>
              <Card>
                <Row>
                  <IconTile icon={Bell} />
                  <Label size={20} weight="700">
                    Send announcement
                  </Label>
                </Row>
                <Chips
                  options={["Selected users", "All users"]}
                  value={audience}
                  onChange={setAudience}
                />
                <Label muted>
                  {audience === "All users"
                    ? "All registered app accounts"
                    : `${selected.length} selected accounts`}
                  . Each message appears in the in-app inbox.
                </Label>
                <Input
                  label="Title"
                  value={title}
                  onChangeText={setTitle}
                  maxLength={100}
                />
                <Input
                  label="Message"
                  value={body}
                  onChangeText={setBody}
                  maxLength={1000}
                  multiline
                />
                <Button
                  title="Review and send"
                  loading={busy}
                  disabled={
                    !title.trim() ||
                    !body.trim() ||
                    (audience === "Selected users" && !selected.length)
                  }
                  onPress={() =>
                    confirm(
                      "Send this notification?",
                      `${audience === "All users" ? "All app users" : selected.length + " selected users"} will receive:\n\n${title}\n${body}`,
                      () =>
                        void run(
                          {
                            action: "send_message",
                            title,
                            body,
                            audience:
                              audience === "All users" ? "all" : "selected",
                            uids: selected,
                          },
                          "Announcement created.",
                        ),
                    )
                  }
                />
              </Card>
              {campaigns.data?.campaigns.map((item) => (
                <Card key={item.id}>
                  <Label weight="700">{item.title}</Label>
                  <Label muted>
                    {item.status} · {new Date(item.created_at).toLocaleString()}
                  </Label>
                  <Button
                    title={
                      item.status === "queued"
                        ? "Continue announcement"
                        : "Refresh announcement status"
                    }
                    variant="secondary"
                    loading={busy}
                    onPress={() =>
                      void run(
                        {
                          action: "process_campaign",
                          campaignId: item.id,
                          retryFailed: true,
                        },
                        "Delivery batch processed. Refresh to see updated campaign status.",
                      )
                    }
                  />
                </Card>
              ))}
            </>
          )}
          {tab === "History" && (
            <Card>
              <Row>
                <IconTile icon={History} />
                <Label size={20} weight="700">
                  Audit history
                </Label>
              </Row>
              {audit.isPending ? (
                <Skeleton />
              ) : audit.error ? (
                <Label>{audit.error.message}</Label>
              ) : (
                audit.data?.events.map((event) => (
                  <View
                    key={event.id}
                    style={{
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderColor: c.border,
                    }}
                  >
                    <Label weight="600">
                      {event.action.replaceAll("_", " ")} · {event.outcome}
                    </Label>
                    <Label muted size={11}>
                      {new Date(event.created_at).toLocaleString()} ·{" "}
                      {event.target_uid || "Campaign / account operation"}
                    </Label>
                  </View>
                ))
              )}
            </Card>
          )}
        </>
      )}
      <Modal
        title="Confirm your identity"
        visible={Boolean(pendingAction)}
        onClose={() => {
          if (!busy) {
            setPendingAction(null);
            setConfirmationPassword("");
          }
        }}
      >
        <Label>
          Confirm your identity before making administrator changes.
        </Label>
        {!usesGoogleOnly(firebaseAuth.currentUser) && (
          <Input
            label="Your password"
            secureTextEntry
            autoCapitalize="none"
            value={confirmationPassword}
            onChangeText={setConfirmationPassword}
          />
        )}
        <Button
          title="Confirm and continue"
          loading={busy}
          disabled={
            !usesGoogleOnly(firebaseAuth.currentUser) && !confirmationPassword
          }
          onPress={() => void confirmPassword()}
        />
      </Modal>
      <Modal
        title="Add user account"
        visible={newUser}
        onClose={() => {
          if (!busy) {
            setNewUser(false);
            setPassword("");
          }
        }}
      >
        <Input label="Full name" value={name} onChangeText={setName} />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Input
          label="Temporary password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <Label muted>
          The user must verify their email when signing in. Share the temporary
          password privately and ask them to change it.
        </Label>
        <Button
          title="Create account"
          loading={busy}
          onPress={() =>
            void run(
              { action: "create_user", name, email, password },
              "Account created.",
            )
          }
        />
      </Modal>
      <Modal
        title="Manage user"
        visible={Boolean(target)}
        onClose={() => {
          if (!busy) setTarget(null);
        }}
      >
        <Label weight="700">{target?.email}</Label>
        {target?.admin?.role === "super" ? (
          <Label>The super administrator account is protected.</Label>
        ) : (
          <>
            {allowed(admin, "subscriptions.manage") && (
              <>
                <Input
                  label="Access duration in days"
                  value={days}
                  onChangeText={setDays}
                  keyboardType="number-pad"
                />
                <Input
                  label="Reason for the change"
                  value={reason}
                  onChangeText={setReason}
                  maxLength={300}
                />
                <Button
                  title="Grant Pro access"
                  disabled={busy || !reason.trim()}
                  onPress={() =>
                    confirm(
                      "Grant Pro access?",
                      `Grant ${days} days of access without charging ${target?.email}?`,
                      () =>
                        void run(
                          {
                            action: "grant_access",
                            uid: target?.uid,
                            days: Number(days),
                            reason,
                          },
                          "Pro access granted.",
                        ),
                    )
                  }
                />
                <Button
                  title="Revoke access and stop autopay"
                  variant="danger"
                  disabled={busy || !reason.trim()}
                  onPress={() =>
                    confirm(
                      "Revoke this user’s access?",
                      "Workspace access ends immediately and Razorpay renewals are cancelled. Past charges are not refunded.",
                      () =>
                        void run(
                          { action: "revoke_access", uid: target?.uid, reason },
                          "Access revoked and renewals stopped.",
                        ),
                    )
                  }
                />
                <Button
                  title="Remove admin access override"
                  variant="secondary"
                  disabled={busy || !reason.trim()}
                  onPress={() =>
                    confirm(
                      "Restore normal billing rules?",
                      "Removes the manual grant or block. Verified payments and trial dates decide access again.",
                      () =>
                        void run(
                          { action: "clear_access", uid: target?.uid, reason },
                          "Normal billing rules restored.",
                        ),
                    )
                  }
                />
              </>
            )}
            {allowed(admin, "users.manage") && (
              <Button
                title={
                  target?.disabled
                    ? "Enable account"
                    : "Disable account and stop autopay"
                }
                variant={target?.disabled ? "secondary" : "danger"}
                disabled={busy}
                onPress={() =>
                  confirm(
                    target?.disabled
                      ? "Enable this account?"
                      : "Disable this account?",
                    target?.disabled
                      ? "The user can sign in again."
                      : "Stops future renewals and blocks account access. Existing records are retained.",
                    () =>
                      void run(
                        {
                          action: "set_disabled",
                          uid: target?.uid,
                          disabled: !target?.disabled,
                        },
                        "Account status updated.",
                      ),
                  )
                }
              />
            )}
            {admin?.role === "super" && (
              <Card>
                <Label weight="700">Sub-admin permissions</Label>
                {Object.entries(permissionLabels).map(([key, label]) => (
                  <Pressable
                    key={key}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: permissions.includes(key) }}
                    onPress={() =>
                      setPermissions((p) =>
                        p.includes(key)
                          ? p.filter((x) => x !== key)
                          : [...p, key],
                      )
                    }
                  >
                    <Row>
                      {permissions.includes(key) ? (
                        <CheckSquare color={c.primary} size={23} />
                      ) : (
                        <Square color={c.secondary} size={23} />
                      )}
                      <Label>{label}</Label>
                    </Row>
                  </Pressable>
                ))}
                <Button
                  title="Save sub-admin permissions"
                  disabled={busy}
                  onPress={() =>
                    confirm(
                      "Save administrator permissions?",
                      `Grant only the selected permissions to ${target?.email}.`,
                      () =>
                        void run(
                          {
                            action: "save_admin",
                            uid: target?.uid,
                            permissions,
                            enabled: true,
                          },
                          "Sub-admin permissions saved.",
                        ),
                    )
                  }
                />
                {target?.admin && (
                  <Button
                    title="Remove administrator access"
                    variant="danger"
                    disabled={busy}
                    onPress={() =>
                      confirm(
                        "Remove admin access?",
                        "Their normal app account stays available.",
                        () =>
                          void run(
                            {
                              action: "save_admin",
                              uid: target?.uid,
                              permissions: [],
                              enabled: false,
                            },
                            "Administrator access removed.",
                          ),
                      )
                    }
                  />
                )}
              </Card>
            )}
          </>
        )}
      </Modal>
    </Screen>
  );
}
