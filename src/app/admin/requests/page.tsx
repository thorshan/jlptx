import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import Requests from "@/admin/Requests";
export default function Page() {
  return (
    <ProtectedRoutes allowedRoles={["s-admin"]}>
      <Requests />
    </ProtectedRoutes>
  );
}
