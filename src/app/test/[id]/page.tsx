import { ProtectedRoutes } from "@/routes/ProtectedRoutes";
import ExamScreen from "@/ui/ExamScreen";

export default function Page() {
  return (
    <ProtectedRoutes>
      <ExamScreen />
    </ProtectedRoutes>
  );
}
