"use client";

import { useUser } from "@/hooks/useUser";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Index from "@/ui/Index";
import { LoadingScreen } from "@/components/LoadingScreen";

export default function Page() {
  const { user, isVerifying } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isVerifying && user) {
      router.replace("/test");
    }
  }, [isVerifying, user, router]);

  if (isVerifying) return <LoadingScreen />;
  if (user) return null;
  return <Index />;
}
