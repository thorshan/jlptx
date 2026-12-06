import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import Logs from "@/admin/Logs";
export default function Page() {
  return (
    <ProtectedRoutes allowedRoles={["s-admin"]}>
      <Logs />
    </ProtectedRoutes>
  );
}
