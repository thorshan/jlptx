import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import Home from "@/ui/Home";

export default function Page() {
  return (
    <ProtectedRoutes>
      <Home />
    </ProtectedRoutes>
  );
}
