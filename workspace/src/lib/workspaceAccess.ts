export class WorkspaceAccessError extends Error {
  constructor(
    message: string,
    public account?: { uid: string; email: string | null },
  ) {
    super(message);
    this.name = "WorkspaceAccessError";
  }
}

export function workspaceAccessError(error: {
  code?: string;
  message?: string;
  details?: string;
}): WorkspaceAccessError {
  const code = error.code || "CONNECTION";
  if (code === "PGRST202")
    return new WorkspaceAccessError(
      "The database update is missing from the connected project. Apply the Firebase database update. Reference: DATABASE-UPDATE.",
    );
  if (code === "42501")
    return new WorkspaceAccessError(
      "Your sign-in was accepted, but database permission was refused. Check that the Firebase account has its database access role. Reference: DATABASE-PERMISSION.",
    );
  if (
    code.startsWith("PGRST3") ||
    /jwt|token|issuer|audience|signature/i.test(error.message || "")
  )
    return new WorkspaceAccessError(
      "The database could not accept your Firebase sign-in. Check the Firebase connection in the Supabase project. Reference: FIREBASE-CONNECTION.",
    );
  if (/Verified Firebase account required/i.test(error.message || ""))
    return new WorkspaceAccessError(
      "The database requires a verified account from the connected Firebase project. Sign out and sign in again. Reference: ACCOUNT-VERIFICATION.",
    );
  if (
    /fetch|network|connection|timeout|took too long/i.test(error.message || "")
  )
    return new WorkspaceAccessError(
      "Couldn’t connect to the database. Check your internet connection and try again. Reference: DATABASE-CONNECTION.",
    );
  return new WorkspaceAccessError(
    "The database refused to open this workspace. Reference: " +
      code.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 30) +
      ".",
  );
}
