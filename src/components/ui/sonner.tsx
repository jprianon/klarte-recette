"use client";

import { Toaster as Sonner } from "sonner";

/** Messages courts, en haut de l'écran : le pouce est en bas. */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      duration={2600}
      offset="calc(env(safe-area-inset-top, 0px) + 12px)"
      mobileOffset={{ top: "calc(env(safe-area-inset-top, 0px) + 10px)" }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-2xl bg-encre px-4 py-3 text-[15px] font-semibold leading-5 text-white",
          actionButton: "ml-auto flex-none rounded-xl bg-white px-3 py-2 text-[14px] font-bold text-encre",
        },
      }}
    />
  );
}
