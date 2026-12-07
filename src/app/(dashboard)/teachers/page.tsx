import { redirect } from "next/navigation";

// Teachers are a filtered view of Staff, not a separate list.
export default function TeachersPage() {
  redirect("/staff?group=teaching");
}
