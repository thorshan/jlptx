"use client";

import React from "react";
import NextLink from "next/link";
import { useRouter, useParams as useNextParams, useSearchParams as useNextSearchParams, usePathname } from "next/navigation";

export function Link({ to, href, children, ...rest }: any) {
  const destination = to ?? href;
  return <NextLink href={destination} {...rest}>{children}</NextLink>;
}

export function BrowserRouter({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useNavigate() {
  const router = useRouter();
  return (to: any, options?: any) => {
    if (typeof to === "number") {
      if (to < 0) router.back();
      else router.forward();
      return;
    }
    const path = typeof to === "string" ? to : to?.pathname || "/";
    if (options?.replace) router.replace(path);
    else router.push(path);
  };
}

export function useParams() {
  return useNextParams() as any;
}

export function useSearchParams() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const sp = useNextSearchParams();
  const setSearchParams = (next: any) => {
    const params = next instanceof Function ? next(new URLSearchParams(sp?.toString())) : next;
    const qs = params?.toString?.() ?? "";
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };
  return [sp, setSearchParams] as any;
}

export function useLocation() {
  const pathname = usePathname();
  const sp = useNextSearchParams();
  const search = sp?.toString() ? `?${sp.toString()}` : "";
  return { pathname, search, hash: "", state: null, key: "default" } as any;
}

export function Navigate({ to, replace }: { to: string; replace?: boolean }) {
  const router = useRouter();
  React.useEffect(() => {
    if (replace) router.replace(to);
    else router.push(to);
  }, [router, to, replace]);
  return null;
}

export function Outlet() {
  return null;
}

export function Route({ children }: any) {
  return <>{children}</>;
}

export function Routes({ children }: any) {
  return <>{children}</>;
}
