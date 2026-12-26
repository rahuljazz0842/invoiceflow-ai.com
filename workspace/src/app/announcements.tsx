import { useQuery } from "@tanstack/react-query";
import { Screen, Card, Label, Button, Skeleton } from "../components/ui";
import { requireSupabase } from "../lib/supabase";
type Message = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
};
export default function Announcements() {
  const inbox = useQuery({
    queryKey: ["admin-inbox"],
    queryFn: async () => {
      const r = await requireSupabase().rpc("my_admin_messages");
      if (r.error) throw Error("Messages could not be loaded.");
      return r.data as Message[];
    },
    retry: false,
  });
  return (
    <Screen
      title="Announcements"
      subtitle="Updates from the InvoiceFlow team"
      back
    >
      <Card>
        <Label>Read announcements from the InvoiceFlow team here.</Label>
        <Button
          title="Refresh messages"
          variant="secondary"
          onPress={() => void inbox.refetch()}
        />
      </Card>
      {inbox.isPending ? (
        <Skeleton />
      ) : inbox.error ? (
        <Card>
          <Label>{inbox.error.message}</Label>
        </Card>
      ) : !inbox.data?.length ? (
        <Card>
          <Label>No announcements yet.</Label>
        </Card>
      ) : (
        inbox.data.map((message) => (
          <Card key={message.id}>
            <Label size={19} weight="700">
              {message.title}
            </Label>
            <Label>{message.body}</Label>
            <Label muted size={11}>
              {new Date(message.created_at).toLocaleString()} ·{" "}
              {message.read_at ? "Read" : "Unread"}
            </Label>
            {!message.read_at && (
              <Button
                title="Mark as read"
                variant="ghost"
                onPress={() => {
                  void requireSupabase()
                    .rpc("read_admin_message", { message_id: message.id })
                    .then(({ error }) => {
                      if (!error) void inbox.refetch();
                    });
                }}
              />
            )}
          </Card>
        ))
      )}
    </Screen>
  );
}
