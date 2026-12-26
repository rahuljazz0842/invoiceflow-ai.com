import { GoogleAuthProvider, EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, type User } from "firebase/auth";
export function usesGoogleOnly(user: User | null) {
  return !!user?.providerData.some(p => p.providerId === "google.com") && !user.providerData.some(p => p.providerId === "password");
}
export async function confirmIdentity(user: User, password: string) {
  if (usesGoogleOnly(user)) await reauthenticateWithPopup(user, new GoogleAuthProvider());
  else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
}
