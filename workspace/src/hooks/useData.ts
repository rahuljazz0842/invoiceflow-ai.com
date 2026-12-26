import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { loadData } from "../services/repository";
import { usePreferences } from "../store/preferences";
import { withTimeout } from "../lib/timeout";
export const useData = () =>
  useQuery({
    queryKey: ["business-data"],
    queryFn: () => withTimeout(loadData()),
    retry: false,
    networkMode: "always",
  });
export function useAction<T>(
  fn: (input: T) => Promise<unknown>,
  message = "Saved successfully",
  onSuccess?: () => void,
) {
  const client = useQueryClient();
  const notify = usePreferences((s) => s.notify);
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["business-data"] });
      notify(message);
      onSuccess?.();
    },
    onError: (error: Error) =>
      notify(
        error.message.includes("balance") ||
          error.message.includes("cannot") ||
          error.message.includes("already")
          ? error.message
          : "We couldn’t save this change. Check your connection and try again.",
      ),
  });
}
