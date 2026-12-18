import { redirect } from "next/navigation";

import { KVIZI_BASE_PATH } from "@/lib/learning-paths";

export default function Page() {
  redirect(KVIZI_BASE_PATH);
}