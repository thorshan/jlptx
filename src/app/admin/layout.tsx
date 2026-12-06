import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import DashboardLayout from "@/admin/DashboardLayout";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoutes allowedRoles={["s-admin", "admin"]}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoutes>
  );
}
