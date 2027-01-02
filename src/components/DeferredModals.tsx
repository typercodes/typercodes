"use client";

import dynamic from "next/dynamic";
import { useApp } from "./AppContext";
import { CommandPalette } from "./CommandPalette";
import { NotificationDrawer } from "./NotificationDrawer";

const SupportModal = dynamic(
  () => import("./SupportModal").then((m) => m.SupportModal),
  { ssr: false }
);
const ChangelogModal = dynamic(
  () => import("./ChangelogModal").then((m) => m.ChangelogModal),
  { ssr: false }
);
const PartnerThemeInspector = dynamic(
  () => import("./PartnerThemeInspector").then((m) => m.PartnerThemeInspector),
  { ssr: false }
);

export function DeferredModals() {
  const { partnerLiveEditor, supportOpen, changelogOpen } = useApp();

  return (
    <>
      <CommandPalette />
      <NotificationDrawer />
      {supportOpen ? <SupportModal /> : null}
      {changelogOpen ? <ChangelogModal /> : null}
      {partnerLiveEditor?.active ? <PartnerThemeInspector /> : null}
    </>
  );
}
