import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import Profile from "@/ui/Profile";

export default function Page() {
  return (
    <ProtectedRoutes>
      <Profile />
    </ProtectedRoutes>
  );
}
