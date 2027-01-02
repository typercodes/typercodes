"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Crown,
  Download,
  ExternalLink,
  EyeOff,
  KeyRound,
  LogOut,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { DiscordIcon } from "@/components/SocialIcons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { safeJson } from "@/lib/http";
import type { PublicUser } from "@/lib/types";

type AccountTab = "account" | "authentication" | "danger";

export default function AccountSettingsPage() {
  const router = useRouter();
  const { user, setUser, clientHydrated, refreshAuth, resetPrefs } = useApp();
  const [activeTab, setActiveTab] = useState<AccountTab>("account");

  // Profile identity
  const [githubHandle, setGithubHandle] = useState("");
  const [twitterHandle, setTwitterHandle] = useState("");
  const [keyboard, setKeyboard] = useState("");
  const [website, setWebsite] = useState("");
  const [bio, setBio] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Privacy & notifications
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);
  const [showStats, setShowStats] = useState(true);
  const [showActivity, setShowActivity] = useState(true);
  const [showAchievements, setShowAchievements] = useState(true);
  const [showOgTag, setShowOgTag] = useState(true);
  const [streakReminders, setStreakReminders] = useState(false);
  const [privacySaving, setPrivacySaving] = useState<string | null>(null);
  const [privacyStatus, setPrivacyStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Discord integration
  const [discordBusy, setDiscordBusy] = useState(false);
  const [discordStatus, setDiscordStatus] = useState<string | null>(null);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Sessions
  const [activeSessions, setActiveSessions] = useState<number | null>(null);
  const [sessionStatus, setSessionStatus] = useState<string | null>(null);

  // Danger zone
  const [dataStatus, setDataStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteStatus, setDeleteStatus] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setGithubHandle(user.githubHandle || "");
    setTwitterHandle(user.profileStyle?.twitterHandle || "");
    setKeyboard(user.profileStyle?.keyboard || "");
    setWebsite(user.profileStyle?.website || "");
    setBio(user.bio || "");
    setShowOnLeaderboard(user.privacy?.showOnLeaderboard !== false);
    setIsPrivate(Boolean(user.privacy?.isPrivate));
    setShowStats(user.privacy?.showStats !== false);
    setShowActivity(user.privacy?.showActivity !== false);
    setShowAchievements(user.privacy?.showAchievements !== false);
    setShowOgTag(user.privacy?.showOgTag !== false);
    setStreakReminders(Boolean(user.streakReminders));

    fetch("/api/account?info=sessions", { cache: "no-store" })
      .then((r) => (r.ok ? safeJson<{ activeSessions?: number }>(r, {}) : null))
      .then((d) => {
        if (d && typeof d.activeSessions === "number") setActiveSessions(d.activeSessions);
      })
      .catch(() => undefined);
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileSaving(true);
    setProfileStatus(null);
    try {
      const res = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubHandle: githubHandle.trim().replace(/^@/, ""),
          bio: bio.trim(),
          profileStyle: {
            ...user.profileStyle,
            twitterHandle: twitterHandle.trim().replace(/^@/, ""),
            keyboard: keyboard.trim(),
            website: website.trim(),
          },
        }),
      });
      const data = await safeJson<{ user?: PublicUser; error?: string }>(res, {});
      if (!res.ok || !data.user) {
        setProfileStatus({ kind: "err", text: data.error || "Could not update profile." });
        return;
      }
      setUser(data.user);
      setProfileStatus({ kind: "ok", text: "Profile updated." });
    } catch {
      setProfileStatus({ kind: "err", text: "Network error." });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleTogglePrivacyField = async (
    key: "showOnLeaderboard" | "isPrivate" | "showStats" | "showActivity" | "showAchievements" | "showOgTag",
    next: boolean
  ) => {
    if (privacySaving) return;
    setPrivacySaving(key);
    setPrivacyStatus(null);
    try {
      const res = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ privacy: { [key]: next } }),
      });
      const data = await safeJson<{ user?: PublicUser; error?: string }>(res, {});
      if (!res.ok || !data.user) {
        setPrivacyStatus({ kind: "err", text: data.error || "Could not update privacy setting." });
        return;
      }
      setUser(data.user);
      if (key === "showOnLeaderboard") setShowOnLeaderboard(next);
      if (key === "isPrivate") setIsPrivate(next);
      if (key === "showStats") setShowStats(next);
      if (key === "showActivity") setShowActivity(next);
      if (key === "showAchievements") setShowAchievements(next);
      if (key === "showOgTag") setShowOgTag(next);
      setPrivacyStatus({ kind: "ok", text: "Preferences updated." });
    } catch {
      setPrivacyStatus({ kind: "err", text: "Network error." });
    } finally {
      setPrivacySaving(null);
    }
  };

  const handleToggleStreakReminders = async () => {
    if (privacySaving) return;
    const next = !streakReminders;
    setPrivacySaving("streakReminders");
    setPrivacyStatus(null);
    try {
      const res = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ streakReminders: next }),
      });
      const data = await safeJson<{ user?: PublicUser; error?: string }>(res, {});
      if (!res.ok || !data.user) {
        setPrivacyStatus({ kind: "err", text: data.error || "Could not update streak reminders." });
        return;
      }
      setUser(data.user);
      setStreakReminders(next);
      setPrivacyStatus({
        kind: "ok",
        text: next ? "Streak reminder emails enabled." : "Streak reminder emails paused.",
      });
    } catch {
      setPrivacyStatus({ kind: "err", text: "Network error." });
    } finally {
      setPrivacySaving(null);
    }
  };

  const handleDiscordSync = async () => {
    setDiscordBusy(true);
    setDiscordStatus(null);
    try {
      const res = await fetch("/api/auth/discord/sync", { method: "POST" });
      const data = await safeJson<{ error?: string; roles?: string[] }>(res, {});
      if (!res.ok) {
        setDiscordStatus(data.error || "Could not sync Discord roles.");
      } else {
        setDiscordStatus(
          data.roles?.length ? `Synced roles: ${data.roles.join(", ")}` : "Discord roles synced."
        );
      }
    } finally {
      setDiscordBusy(false);
    }
  };

  const handleDiscordDisconnect = async () => {
    setDiscordBusy(true);
    setDiscordStatus(null);
    try {
      const res = await fetch("/api/auth/discord/disconnect", { method: "POST" });
      if (res.ok) {
        await refreshAuth();
        setDiscordStatus("Discord disconnected.");
      } else {
        setDiscordStatus("Could not disconnect Discord.");
      }
    } finally {
      setDiscordBusy(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 8) {
      setPasswordStatus({ kind: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ kind: "err", text: "New passwords do not match." });
      return;
    }
    setPasswordSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await safeJson<{ error?: string }>(res, {});
      if (!res.ok) {
        setPasswordStatus({ kind: "err", text: data.error || "Could not update password." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({ kind: "ok", text: "Password updated and other sessions signed out." });
    } catch {
      setPasswordStatus({ kind: "err", text: "Network error." });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setSessionStatus(null);
    const res = await fetch("/api/account?scope=other-sessions", { method: "DELETE" });
    const data = await safeJson<{ revoked?: number }>(res, {});
    if (res.ok) {
      const revoked = data.revoked ?? 0;
      setActiveSessions(1);
      setSessionStatus(
        revoked > 0
          ? `Signed out ${revoked} other device${revoked === 1 ? "" : "s"}.`
          : "No other active sessions found."
      );
    }
  };

  const handleClearHistory = async () => {
    setDataStatus(null);
    const res = await fetch("/api/account?scope=history", { method: "DELETE" });
    const data = await safeJson<{ deleted?: number }>(res, {});
    if (res.ok) {
      setDataStatus({
        kind: "ok",
        text: `Cleared ${data.deleted ?? 0} saved test result${data.deleted === 1 ? "" : "s"}.`,
      });
      await refreshAuth();
    } else {
      setDataStatus({ kind: "err", text: "Could not clear test history." });
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteStatus(null);
    const res = await fetch("/api/profile/me", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword }),
    });
    const data = await safeJson<{ ok?: boolean; error?: string }>(res, {});
    if (!res.ok || !data.ok) {
      setDeleteStatus(data.error || "Could not delete account.");
      return;
    }
    setUser(null);
    router.push("/");
    router.refresh();
  };

  if (!clientHydrated) {
    return (
      <div className="w-full max-w-[1060px] mx-auto mb-auto pt-4 pb-12">
        <div className="text-sm text-[var(--sub)]">loading account settings...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full max-w-[540px] mx-auto mb-auto pt-10 pb-16 flex flex-col gap-4 rounded-xl bg-[var(--bg-alt)] p-7">
        <div className="flex items-center gap-2.5 text-base font-medium text-[var(--text)]">
          <User size={18} className="text-[var(--main)]" />
          <span>account settings</span>
        </div>
        <p className="text-xs text-[var(--sub)] leading-relaxed">
          Sign in to manage your profile identity, Discord integration, privacy controls, password,
          active sessions, and saved history.
        </p>
        <div className="flex items-center gap-3 pt-1">
          <Link href="/login?next=/account-settings" className="tc-btn-primary text-xs px-5 py-2.5">
            sign in
          </Link>
          <Link href="/settings" className="tc-btn-subtle text-xs px-4 py-2.5">
            typing settings
          </Link>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: "account", label: "account", icon: <User size={15} /> },
    { id: "authentication", label: "authentication", icon: <KeyRound size={15} /> },
    { id: "danger", label: "danger zone", icon: <AlertTriangle size={15} /> },
  ];

  const privacyRows: Array<{
    key: "showOnLeaderboard" | "isPrivate" | "showStats" | "showActivity" | "showAchievements" | "showOgTag";
    title: string;
    desc: string;
    value: boolean;
    visible?: boolean;
  }> = [
    {
      key: "showOnLeaderboard",
      title: "visible on leaderboards",
      desc: "Show your ranked runs on public all-time, daily, and weekly leaderboards.",
      value: showOnLeaderboard,
    },
    {
      key: "isPrivate",
      title: "private profile",
      desc: "Hide your public profile page and stats from other visitors.",
      value: isPrivate,
    },
    {
      key: "showStats",
      title: "show stats & personal bests",
      desc: "Display your personal bests, typing totals, and recent runs on your public profile.",
      value: showStats,
    },
    {
      key: "showActivity",
      title: "show activity heatmap",
      desc: "Display your 12-month typing activity calendar on your profile.",
      value: showActivity,
    },
    {
      key: "showAchievements",
      title: "show achievements",
      desc: "Display unlocked achievements and rank badges on your public profile.",
      value: showAchievements,
    },
    {
      key: "showOgTag",
      title: "show OG badge",
      desc: "Display your early adopter OG badge on your profile and leaderboard rows.",
      value: showOgTag,
      visible: Boolean(user.isOg),
    },
  ];

  return (
    <div className="w-full max-w-[1060px] mx-auto mb-auto pt-4 pb-12 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium text-[var(--text)] tracking-tight">
            account settings
          </h1>
          <p className="text-xs text-[var(--sub)] mt-1">
            manage your profile identity, privacy, integrations, security, and saved data
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/profile" className="tc-btn-subtle text-xs py-2 px-3">
            <User size={13} />
            <span>profile</span>
          </Link>
          <Link href="/settings" className="tc-btn-subtle text-xs py-2 px-3">
            <span>typing settings</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      {/* Fixed 2-column layout so switching tabs never shifts width or vertical position */}
      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] items-start gap-6">
        <aside className="rounded-xl bg-[var(--bg-alt)] p-2 flex md:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap text-left ${
                  active
                    ? "bg-[var(--bg)] text-[var(--main)] font-medium"
                    : "text-[var(--sub)] hover:text-[var(--text)]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="min-w-0 flex flex-col gap-5">
          {activeTab === "account" && (
            <>
              {/* Discord Integration */}
              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <DiscordIcon size={15} />
                    <span>discord integration</span>
                  </div>
                  <p className="text-xs text-[var(--sub)] mt-1 leading-relaxed">
                    {user.discordId
                      ? `Connected as @${user.discordUsername || "discord"}. Rank, OG, and Partner roles sync automatically.`
                      : "Connect your Discord account to receive automatic WPM rank, OG, and Partner roles in the community server."}
                  </p>
                  {discordStatus && (
                    <p className="text-xs text-[var(--main)] mt-1.5">{discordStatus}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {user.discordId ? (
                    <>
                      <button
                        type="button"
                        disabled={discordBusy}
                        onClick={handleDiscordSync}
                        className="tc-mt-btn bg-[var(--bg)] hover:bg-[var(--text)] hover:text-[var(--bg)] text-xs py-2 px-3"
                      >
                        <RefreshCw size={12} className={discordBusy ? "animate-spin" : ""} />
                        <span>sync roles</span>
                      </button>
                      <button
                        type="button"
                        disabled={discordBusy}
                        onClick={handleDiscordDisconnect}
                        className="tc-mt-btn bg-[var(--bg)] text-[var(--error)] hover:bg-[var(--error)] hover:text-white text-xs py-2 px-3"
                      >
                        unlink
                      </button>
                    </>
                  ) : (
                    <a
                      href="/api/auth/discord/connect"
                      className="tc-btn-primary text-xs py-2 px-4"
                    >
                      link discord
                    </a>
                  )}
                </div>
              </div>

              {/* Profile Identity */}
              <form
                onSubmit={handleSaveProfile}
                className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <User size={14} className="text-[var(--main)]" />
                    <span>profile identity</span>
                  </div>
                  <span className="text-[0.7rem] text-[var(--sub)]">{user.email}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[0.68rem] text-[var(--sub)]">username</label>
                    <input
                      type="text"
                      value={user.username}
                      disabled
                      className="tc-input bg-[var(--bg)] opacity-60 cursor-not-allowed text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[0.68rem] text-[var(--sub)]">github handle</label>
                    <input
                      type="text"
                      value={githubHandle}
                      onChange={(e) => setGithubHandle(e.target.value.replace(/^@/, ""))}
                      placeholder="username (without @)"
                      className="tc-input bg-[var(--bg)] text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[0.68rem] text-[var(--sub)]">x / twitter handle</label>
                    <input
                      type="text"
                      value={twitterHandle}
                      onChange={(e) => setTwitterHandle(e.target.value.replace(/^@/, ""))}
                      placeholder="handle (without @)"
                      className="tc-input bg-[var(--bg)] text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[0.68rem] text-[var(--sub)]">keyboard</label>
                    <input
                      type="text"
                      value={keyboard}
                      onChange={(e) => setKeyboard(e.target.value.slice(0, 60))}
                      placeholder="e.g. Wooting 60HE, Keychron Q1"
                      className="tc-input bg-[var(--bg)] text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[0.68rem] text-[var(--sub)]">website</label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value.slice(0, 120))}
                    placeholder="https://example.dev"
                    className="tc-input bg-[var(--bg)] text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[0.68rem] text-[var(--sub)]">bio</label>
                    <span className="text-[0.66rem] text-[var(--sub)] tabular-nums">
                      {bio.length}/220
                    </span>
                  </div>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, 220))}
                    rows={2}
                    placeholder="Short bio..."
                    className="tc-input bg-[var(--bg)] text-xs resize-y"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`text-xs ${
                      profileStatus?.kind === "ok" ? "text-[var(--main)]" : "text-[var(--error)]"
                    }`}
                  >
                    {profileStatus?.text ?? ""}
                  </span>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="tc-btn-primary text-xs py-2 px-4"
                  >
                    {profileSaving ? "saving..." : "save profile"}
                  </button>
                </div>
              </form>

              {/* Privacy & Notifications */}
              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <EyeOff size={14} className="text-[var(--main)]" />
                    <span>privacy &amp; visibility</span>
                  </div>
                  {privacyStatus && (
                    <span
                      className={`text-xs ${
                        privacyStatus.kind === "ok" ? "text-[var(--main)]" : "text-[var(--error)]"
                      }`}
                    >
                      {privacyStatus.text}
                    </span>
                  )}
                </div>

                <div className="flex flex-col divide-y divide-[var(--bg)]">
                  {privacyRows
                    .filter((row) => row.visible !== false)
                    .map((row) => (
                      <div
                        key={row.key}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-xs text-[var(--text)]">{row.title}</div>
                          <p className="text-[0.7rem] text-[var(--sub)] mt-0.5">{row.desc}</p>
                        </div>
                        <button
                          type="button"
                          disabled={privacySaving !== null}
                          onClick={() => handleTogglePrivacyField(row.key, !row.value)}
                          className={`tc-mt-btn text-xs py-1.5 px-3 shrink-0 ${
                            row.value
                              ? "bg-[var(--main)] text-[var(--bg)]"
                              : "bg-[var(--bg)] text-[var(--sub)] hover:text-[var(--text)]"
                          }`}
                        >
                          {privacySaving === row.key ? "saving..." : row.value ? "on" : "off"}
                        </button>
                      </div>
                    ))}

                  <div className="pt-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-[var(--text)]">
                        <Bell size={12} className="text-[var(--main)]" />
                        <span>daily streak reminder emails</span>
                      </div>
                      <p className="text-[0.7rem] text-[var(--sub)] mt-0.5">
                        Get an email reminder if your daily streak is about to expire.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={privacySaving !== null}
                      onClick={handleToggleStreakReminders}
                      className={`tc-mt-btn text-xs py-1.5 px-3 shrink-0 ${
                        streakReminders
                          ? "bg-[var(--main)] text-[var(--bg)]"
                          : "bg-[var(--bg)] text-[var(--sub)] hover:text-[var(--text)]"
                      }`}
                    >
                      {privacySaving === "streakReminders"
                        ? "saving..."
                        : streakReminders
                        ? "on"
                        : "off"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Export History */}
              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <Download size={14} className="text-[var(--main)]" />
                    <span>export history</span>
                  </div>
                  <p className="text-xs text-[var(--sub)] mt-1">
                    Download your full test history and Syntax DNA metrics.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="/api/account?export=json"
                    className="tc-mt-btn bg-[var(--bg)] hover:bg-[var(--text)] hover:text-[var(--bg)] text-xs py-2 px-3"
                  >
                    <Download size={13} />
                    <span>json</span>
                  </a>
                  <a
                    href="/api/account?export=csv"
                    className="tc-mt-btn bg-[var(--bg)] hover:bg-[var(--text)] hover:text-[var(--bg)] text-xs py-2 px-3"
                  >
                    <Download size={13} />
                    <span>csv</span>
                  </a>
                </div>
              </div>
            </>
          )}

          {activeTab === "authentication" && (
            <>
              <form
                onSubmit={handleUpdatePassword}
                className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col gap-4"
              >
                <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                  <Shield size={14} className="text-[var(--main)]" />
                  <span>change password</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="current password"
                    required
                    autoComplete="current-password"
                    className="tc-input bg-[var(--bg)] text-xs"
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="new password (min 8)"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="tc-input bg-[var(--bg)] text-xs"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="confirm new password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="tc-input bg-[var(--bg)] text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    className={`text-xs ${
                      passwordStatus?.kind === "ok" ? "text-[var(--main)]" : "text-[var(--error)]"
                    }`}
                  >
                    {passwordStatus?.text ?? ""}
                  </span>
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="tc-btn-primary text-xs py-2 px-4"
                  >
                    {passwordSaving ? "updating..." : "update password"}
                  </button>
                </div>
              </form>

              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <LogOut size={14} className="text-[var(--main)]" />
                    <span>active sessions</span>
                  </div>
                  <p className="text-xs text-[var(--sub)] mt-1">
                    {activeSessions === null
                      ? "checking active sessions..."
                      : `${activeSessions} active session${activeSessions === 1 ? "" : "s"}`}
                  </p>
                  {sessionStatus && <p className="text-xs text-[var(--main)] mt-1">{sessionStatus}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        title: "sign out other devices?",
                        description:
                          "Every other active session on your account will be revoked immediately. This device stays signed in.",
                        confirmLabel: "sign out others",
                        danger: true,
                        onConfirm: handleRevokeOtherSessions,
                      })
                    }
                    className="tc-mt-btn bg-[var(--bg)] hover:bg-[var(--text)] hover:text-[var(--bg)] text-xs py-2 px-3"
                  >
                    sign out other devices
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/auth/logout", { method: "POST" });
                      setUser(null);
                      router.push("/");
                      router.refresh();
                    }}
                    className="tc-mt-btn bg-[var(--bg)] text-[var(--error)] hover:bg-[var(--error)] hover:text-white text-xs py-2 px-3"
                  >
                    sign out this device
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === "danger" && (
            <>
              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <RotateCcw size={14} className="text-[var(--main)]" />
                    <span>reset typing settings</span>
                  </div>
                  <p className="text-xs text-[var(--sub)] mt-1">
                    Restore all typing, caret, sound, and theme preferences back to defaults.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: "reset typing settings?",
                      description:
                        "Every typing, caret, sound, and theme preference will be restored to default.",
                      confirmLabel: "reset settings",
                      danger: true,
                      onConfirm: () => {
                        resetPrefs();
                        setDataStatus({ kind: "ok", text: "Typing settings reset to defaults." });
                      },
                    })
                  }
                  className="tc-mt-btn bg-[var(--bg)] hover:bg-[var(--text)] hover:text-[var(--bg)] text-xs py-2 px-4 shrink-0"
                >
                  reset settings
                </button>
              </div>

              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-[var(--text)] font-medium">
                    <Trash2 size={14} className="text-[var(--error)]" />
                    <span>clear test history</span>
                  </div>
                  <p className="text-xs text-[var(--sub)] mt-1">
                    Permanently delete all saved typing results, personal bests, streaks, and Syntax DNA
                    history. <span className="text-[var(--error)]">You cannot undo this.</span>
                  </p>
                  {dataStatus && (
                    <p
                      className={`text-xs mt-1.5 ${
                        dataStatus.kind === "ok" ? "text-[var(--main)]" : "text-[var(--error)]"
                      }`}
                    >
                      {dataStatus.text}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDataStatus(null);
                    setConfirmState({
                      title: "clear test history?",
                      description:
                        "Permanently delete all saved typing results, personal bests, streaks, and Syntax DNA history for your account.",
                      confirmLabel: "clear history",
                      danger: true,
                      onConfirm: handleClearHistory,
                    });
                  }}
                  className="tc-mt-btn bg-[var(--bg)] text-[var(--error)] hover:bg-[var(--error)] hover:text-white text-xs py-2 px-4 shrink-0"
                >
                  <Trash2 size={13} />
                  <span>clear history</span>
                </button>
              </div>

              <div className="rounded-xl bg-[var(--bg-alt)] p-5 flex flex-col gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm text-[var(--error)] font-medium">
                    <Crown size={14} />
                    <span>delete account</span>
                  </div>
                  <p className="text-xs text-[var(--sub)] mt-1">
                    Permanently delete your account, profile, results, and sessions. Enter your
                    password to confirm.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="current password to confirm"
                    autoComplete="current-password"
                    className="tc-input bg-[var(--bg)] text-xs sm:max-w-xs"
                  />
                  <button
                    type="button"
                    disabled={!deletePassword}
                    onClick={() =>
                      setConfirmState({
                        title: "permanently delete account?",
                        description:
                          "Your account, profile, and all typing history will be permanently deleted.",
                        confirmLabel: "delete account",
                        danger: true,
                        onConfirm: handleDeleteAccount,
                      })
                    }
                    className="tc-mt-btn bg-[var(--bg)] text-[var(--error)] hover:bg-[var(--error)] hover:text-white text-xs py-2 px-4 shrink-0 disabled:opacity-40"
                  >
                    delete account
                  </button>
                </div>
                {deleteStatus && <p className="text-xs text-[var(--error)]">{deleteStatus}</p>}
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmLabel={confirmState?.confirmLabel || "confirm"}
        danger={confirmState?.danger}
        loading={confirmBusy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmBusy(true);
          try {
            await confirmState.onConfirm();
          } finally {
            setConfirmBusy(false);
            setConfirmState(null);
          }
        }}
      />
    </div>
  );
}
