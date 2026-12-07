import { redirect } from "next/navigation";

/** No passwords on the demo: every "Inloggen" (a group, an event, the admin) leads to /probeer. */
export default function LoginPage() {
  redirect("/probeer");
}
