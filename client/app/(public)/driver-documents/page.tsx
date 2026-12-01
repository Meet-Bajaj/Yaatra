import { redirect } from "next/navigation";

export default function DriverDocumentsRedirectPage() {
  redirect("/driver/vehicles");
}
