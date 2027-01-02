"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { useApp } from "./AppContext";
import { CommandPalette } from "./CommandPalette";
import { NotificationDrawer } from "./NotificationDrawer";

const SupportModal = dynamic(
  () => import("./SupportModal").then((m) => m.SupportModal),
  { ssr: false, loading: () => null }
);
const ChangelogModal = dynamic(
  () => import("./ChangelogModal").then((m) => m.ChangelogModal),
  { ssr: false, loading: () => null }
);
const PartnerThemeInspector = dynamic(
  () => import("./PartnerThemeInspector").then((m) => m.PartnerThemeInspector),
  { ssr: false, loading: () => null }
);

export function DeferredModals() {
  const { partnerLiveEditor, supportOpen, changelogOpen } = useApp();

  return (
    <>
      <CommandPalette />
      <NotificationDrawer />
      <Suspense fallback={null}>
        {supportOpen ? <SupportModal /> : null}
        {changelogOpen ? <ChangelogModal /> : null}
        {partnerLiveEditor?.active ? <PartnerThemeInspector /> : null}
      </Suspense>
    </>
  );
}
