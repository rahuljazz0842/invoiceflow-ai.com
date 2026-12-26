export function authErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    "auth/wrong-password": "Incorrect email or password. Please try again.",
    "auth/invalid-credential": "Incorrect email or password. Please try again.",
    "auth/user-not-found": "Incorrect email or password. Please try again.",
    "auth/invalid-login-credentials":
      "Incorrect email or password. Please try again.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/email-already-in-use":
      "This email already has an account. Please sign in instead.",
    "auth/weak-password":
      "Choose a stronger password with at least 8 characters.",
    "auth/too-many-requests":
      "Too many attempts. Please wait a few minutes and try again.",
    "auth/network-request-failed":
      "Check your internet connection and try again.",
    "auth/user-disabled":
      "This account has been disabled. Please contact support.",
    "auth/requires-recent-login":
      "Please sign out and sign in again before making this change.",
  };
  return (
    (code && messages[code]) ||
    "We couldn’t complete that request. Check your details and connection, then try again."
  );
}
