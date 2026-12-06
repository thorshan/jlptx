import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import AdsInsights from "@/admin/AdsInsights";
export default function Page() {
  return (
    <ProtectedRoutes allowedRoles={["s-admin"]}>
      <AdsInsights />
    </ProtectedRoutes>
  );
}
