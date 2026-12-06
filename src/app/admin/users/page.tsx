import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import Users from "@/admin/Users";
export default function Page() {
  return (
    <ProtectedRoutes allowedRoles={["s-admin"]}>
      <Users />
    </ProtectedRoutes>
  );
}
