"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useToast } from "./toast";

/** Shows a one-off toast (e.g. after a password reset) and removes the query flag from the URL. */
export function Flash({ message }: { message: string | null }) {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef(false);

  useEffect(() => {
    if (!message || shown.current) return;
    shown.current = true;
    toast({ message });
    router.replace(pathname, { scroll: false });
  }, [message, toast, router, pathname]);

  return null;
}
