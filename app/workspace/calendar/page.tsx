import { redirect } from "next/navigation";

// Guest booking replaced client accounts: no registration or client portal.
export default function RedirectPage() {
  redirect("/workspace/book");
}
