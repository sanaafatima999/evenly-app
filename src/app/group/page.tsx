"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import UpiAppPicker, { type UpiTarget } from "~/components/payments/UpiAppPicker";

type SplitGroup = { id: string; name: string; type: string; code: string; members: string[]; createdAt: string; };
type Split = {
  id: number;
  title: string;
  categoryKey: string;
  amount: number;
  meta: string;
  delta: number;
  peopleCount?: number;
  participants?: string[];
  groupId?: string;
  groupName?: string;
  serverId?: string;
  paidByName?: string;
  paidByUpiVpa?: string | null;
};

/** Equal shares payload for the sync API (member names as stored). */
function equalShares(names: string[], totalMinor: number) {
  const count = Math.max(1, names.length);
  const base = Math.floor(totalMinor / count);
  const remainder = totalMinor % count;
  return names.map((name, index) => ({
    name: name.replace(/\s*\(you\)\s*$/i, ""),
    amountMinor: base + (index < remainder ? 1 : 0),
  }));
}

const GROUPS_KEY = "evenly-groups";
const SPLITS_KEY = "evenly-splits";

function inr(value: number) {
  return "\u20B9" + Math.round(value).toLocaleString("en-IN");
}

function GroupPageInner() {
  const params = useSearchParams();
  const id = params.get("id") || "";
  const [group, setGroup] = useState<SplitGroup | null>(null);
  const [splits, setSplits] = useState<Split[]>([]);
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [upiTarget, setUpiTarget] = useState<UpiTarget | null>(null);
  const serverSyncedRef = useRef(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberQuery, setMemberQuery] = useState("");
  const [memberResults, setMemberResults] = useState<
    { id: string; full_name: string | null }[]
  >([]);
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [editingGroup, setEditingGroup] = useState(false);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("Friends");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!id || !id.startsWith("grp_")) return;
      try {
        const response = await fetch(`/api/groups/${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const json = await response.json().catch(() => null);
        const data = json?.data as { group?: SplitGroup; splits?: Split[] } | undefined;
        if (!data?.group || cancelled) return;
        serverSyncedRef.current = true;
        setGroup(data.group);
        if (Array.isArray(data.splits)) setSplits(data.splits);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(GROUPS_KEY);
      if (raw) {
        const groups: SplitGroup[] = JSON.parse(raw);
        setGroup(groups.find((g) => g.id === id) || null);
      }
    } catch {}
    try {
      const rawSplits = localStorage.getItem(SPLITS_KEY);
      if (rawSplits) {
        const parsed = JSON.parse(rawSplits);
        if (Array.isArray(parsed)) setSplits(parsed);
      }
    } catch {}
  }, [id]);

  const groupSplits = useMemo(
    () => splits.filter((s) => s.groupId === id || (group && s.groupName === group.name) || (group && s.title === group.name)),
    [splits, id, group]
  );
  const totalSpent = groupSplits.reduce((sum, s) => sum + s.amount, 0);
  const youAreOwed = groupSplits.reduce((sum, s) => sum + (s.delta > 0 ? s.delta : 0), 0);
  const youOwe = groupSplits.reduce((sum, s) => sum + (s.delta < 0 ? Math.abs(s.delta) : 0), 0);
  const membersCount = Math.max(1, group?.members.length || 1);
  const amtNum = Number(amount);
  const validAmount = Number.isFinite(amtNum) && amtNum > 0;
  const perPerson = validAmount ? Math.ceil(amtNum / membersCount) : 0;

  const addExpense = () => {
    if (!group || !validAmount) return;
    const amt = Math.round(amtNum);
    const each = Math.ceil(amt / membersCount);
    const split: Split = {
      id: Date.now(),
      title: group.name,
      categoryKey: "bills",
      amount: amt,
      meta: `You paid · split with ${membersCount - 1} people`,
      delta: amt - each,
      peopleCount: membersCount,
      participants: group.members.length ? group.members : ["You"],
      groupId: group.id,
      groupName: group.name,
    };
    const next = [split, ...splits];
    setSplits(next);
    try { localStorage.setItem(SPLITS_KEY, JSON.stringify(next.slice(0, 100))); } catch {}
    setAmount("");
    setNotice("Expense added to group.");
    setTimeout(() => setNotice(null), 2200);
    setUpiTarget({ title: group.name, amount: each, note: `Evenly: ${group.name}`, splitId: split.id });

    // Sync to the backend so other group members see it on their devices.
    if (serverSyncedRef.current && group.id.startsWith("grp_")) {
      const names = group.members.length ? group.members : ["You"];
      void (async () => {
        try {
          const response = await fetch("/api/splits", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              clientId: String(split.id),
              title: group.name,
              categoryKey: "bills",
              amount: amt,
              splitMode: "equal",
              groupId: group.id,
              shares: equalShares(names, Math.round(amt * 100)),
            }),
          });
          const json = await response.json().catch(() => null);
          const serverId = json?.data?.split?.serverId as string | undefined;
          if (response.ok && serverId) {
            setSplits((previous) => {
              const updated = previous.map((entry) =>
                entry.id === split.id ? { ...entry, serverId } : entry,
              );
              try { localStorage.setItem(SPLITS_KEY, JSON.stringify(updated.slice(0, 100))); } catch {}
              return updated;
            });
          }
        } catch {}
      })();
    }
  };

  // Look up registered Evenly users so they can be added as real members.
  useEffect(() => {
    if (!showAddMember) return;
    const term = memberQuery.trim();
    if (term.length < 2) {
      setMemberResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetch(`/api/users/search?q=${encodeURIComponent(term)}`)
        .then(async (response) => {
          const json = await response.json().catch(() => null);
          if (!response.ok) return [];
          return (json?.data ?? []) as {
            id: string;
            full_name: string | null;
            upi_vpa?: string | null;
          }[];
        })
        .then((rows) => {
          if (!cancelled) setMemberResults(rows);
        })
        .catch(() => {
          if (!cancelled) setMemberResults([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [memberQuery, showAddMember]);

  const saveLocalMember = (nextName: string) => {
    if (!group) return;
    const updated = { ...group, members: [...group.members, nextName] };
    setGroup(updated);
    try {
      const raw = localStorage.getItem(GROUPS_KEY);
      const groups: SplitGroup[] = raw ? JSON.parse(raw) : [];
      const next = groups.map((g) => (g.id === group.id ? updated : g));
      localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
    } catch {}
  };

  const addMemberByName = async (rawName: string) => {
    if (!group) return;
    const nextName = rawName.trim().slice(0, 40);
    if (!nextName) {
      setMemberError("Enter a name to add.");
      return;
    }
    if (
      group.members.some((m) => m.toLowerCase() === nextName.toLowerCase())
    ) {
      setMemberError("That person is already in the group.");
      return;
    }
    setMemberBusy(true);
    setMemberError(null);
    try {
      if (serverSyncedRef.current && group.id.startsWith("grp_")) {
        try {
          const response = await fetch(
            `/api/groups/${encodeURIComponent(group.id)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: nextName }),
            },
          );
          const json = await response.json().catch(() => null);
          const updated = json?.data as SplitGroup | undefined;
          if (response.ok && updated) {
            setGroup(updated);
            setMemberQuery("");
            setMemberResults([]);
            setShowAddMember(false);
            return;
          }
          if (!response.ok) {
            setMemberError(
              json?.error?.message ?? "Could not add that person. Try again.",
            );
            return;
          }
        } catch {}
      }
      saveLocalMember(nextName);
      setMemberQuery("");
      setMemberResults([]);
      setShowAddMember(false);
    } finally {
      setMemberBusy(false);
    }
  };

  const addRegisteredMember = async (target: {
    id: string;
    full_name: string | null;
  }) => {
    if (!group) return;
    const name = (target.full_name ?? "Evenly user").trim();
    if (group.members.some((m) => m.toLowerCase() === name.toLowerCase())) {
      setMemberError("That person is already in the group.");
      return;
    }
    setMemberBusy(true);
    setMemberError(null);
    try {
      if (serverSyncedRef.current && group.id.startsWith("grp_")) {
        try {
          const response = await fetch(
            `/api/groups/${encodeURIComponent(group.id)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ userId: target.id }),
            },
          );
          const json = await response.json().catch(() => null);
          const updated = json?.data as SplitGroup | undefined;
          if (response.ok && updated) {
            setGroup(updated);
            setMemberQuery("");
            setMemberResults([]);
            setShowAddMember(false);
            return;
          }
          if (!response.ok) {
            setMemberError(
              json?.error?.message ?? "Could not add that person. Try again.",
            );
            return;
          }
        } catch {}
      }
      saveLocalMember(name);
      setMemberQuery("");
      setMemberResults([]);
      setShowAddMember(false);
    } finally {
      setMemberBusy(false);
    }
  };

  const recordUpiPaid = (via: "upi" | "cash", appName?: string) => {
    const target = upiTarget;
    if (!target?.splitId) return;
    const label = via === "cash" ? "paid cash" : appName ? `paid via ${appName}` : "paid via UPI app";
    const settled = splits.find((s) => s.id === target.splitId);
    const next = splits.map((s) =>
      s.id === target.splitId ? { ...s, delta: 0, meta: `${s.meta} · ${label}` } : s,
    );
    setSplits(next);
    try { localStorage.setItem(SPLITS_KEY, JSON.stringify(next.slice(0, 100))); } catch {}
    if (settled?.serverId) {
      void fetch(`/api/splits/${encodeURIComponent(settled.serverId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "settle", via, appName }),
      }).catch(() => undefined);
    }
    setNotice(via === "cash" ? "Recorded as paid in cash." : "Recorded as paid via UPI app.");
    setTimeout(() => setNotice(null), 2200);
  };

  return (
    <main style={{ minHeight: "100vh", background: "#F7F1EA", color: "#1a1208", padding: "20px 16px 40px", maxWidth: 720, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18 }}>
        <button type="button" onClick={() => { window.location.href = "/home"; }} style={{ border: "none", background: "transparent", color: "#9a6a52", fontSize: 14, fontWeight: 600, cursor: "pointer", padding: 0 }}>← Back</button>
        <span className="wordmark" style={{ fontSize: 26, lineHeight: 1 }}>evenly</span>
        <div style={{ width: 44 }} />
      </div>

      {!group ? (
        <div style={{ background: "#fff", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 18, padding: 18 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontFamily: "Playfair Display, Georgia, serif" }}>Group not found</h1>
          <p style={{ margin: "8px 0 0", fontSize: 14, color: "#6b5a4a" }}>This group may have been removed or not created on this device.</p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#9a6a52", textTransform: "uppercase", letterSpacing: ".05em" }}>{group.type} group</p>
              {!editingGroup ? (
                <h1 style={{ margin: "6px 0 4px", fontSize: 32, lineHeight: 1.1, fontFamily: "Playfair Display, Georgia, serif" }}>{group.name}</h1>
              ) : (
                <div style={{ display: "grid", gap: 8, marginTop: 8, maxWidth: 360 }}>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Group name" style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid rgba(26,18,8,0.14)", fontSize: 15 }} />
                  <select value={editType} onChange={(e) => setEditType(e.target.value)} style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid rgba(26,18,8,0.14)", fontSize: 14, background: "#fff" }}>
                    <option>Friends</option><option>Flatmates</option><option>Office</option><option>Other</option>
                  </select>
                </div>
              )}
              <p style={{ margin: 0, fontSize: 13, color: "#6b5a4a" }}>Code: {group.code} · {membersCount} member(s)</p>
            </div>
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
              {!editingGroup ? (
                <button type="button" onClick={() => { setEditName(group.name); setEditType(group.type || "Friends"); setEditingGroup(true); }} style={{ border: "1px solid rgba(26,18,8,0.12)", background: "#fff", color: "#1a1208", borderRadius: 999, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Edit</button>
              ) : (
                <>
                  <button type="button" onClick={() => {
                    const name = editName.trim() || group.name;
                    const type = editType.trim() || group.type;
                    const updated = { ...group, name, type };
                    setGroup(updated);
                    try {
                      const raw = localStorage.getItem(GROUPS_KEY);
                      const groups = raw ? JSON.parse(raw) : [];
                      localStorage.setItem(GROUPS_KEY, JSON.stringify(groups.map((g: any) => g.id === group.id ? { ...g, name, type } : g)));
                    } catch {}
                    try {
                      const rawS = localStorage.getItem(SPLITS_KEY);
                      const sp = rawS ? JSON.parse(rawS) : [];
                      localStorage.setItem(SPLITS_KEY, JSON.stringify(sp.map((x: any) => (x.groupId === group.id || x.groupName === group.name) ? { ...x, groupName: name } : x)));
                      setSplits((prev) => prev.map((x) => (x.groupId === group.id || x.groupName === group.name) ? { ...x, groupName: name } : x));
                    } catch {}
                    setEditingGroup(false);
                    setNotice("Group updated.");
                    setTimeout(() => setNotice(null), 1800);
                  }} style={{ border: "none", background: "#0b1444", color: "#fff", borderRadius: 999, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Save</button>
                  <button type="button" onClick={() => setEditingGroup(false)} style={{ border: "1px solid rgba(26,18,8,0.12)", background: "#fff", color: "#1a1208", borderRadius: 999, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                </>
              )}
            </div>
          </div>
          {editingGroup && (
            <div style={{ marginTop: 10 }}>
              <button type="button" onClick={() => {
                if (!confirm("Delete this group? This removes it from this device.")) return;
                try {
                  const raw = localStorage.getItem(GROUPS_KEY);
                  const groups = raw ? JSON.parse(raw) : [];
                  localStorage.setItem(GROUPS_KEY, JSON.stringify(groups.filter((g: any) => g.id !== group.id)));
                  const rawS = localStorage.getItem(SPLITS_KEY);
                  const sp = rawS ? JSON.parse(rawS) : [];
                  localStorage.setItem(SPLITS_KEY, JSON.stringify(sp.filter((x: any) => x.groupId !== group.id && x.groupName !== group.name)));
                } catch {}
                window.location.href = "/home";
              }} style={{ border: "1px solid rgba(192,57,43,0.25)", background: "#fff5f4", color: "#b03a2e", borderRadius: 999, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Delete group</button>
            </div>
          )}

<section style={{ marginTop: 18, background: "#fff", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 18, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontFamily: "Playfair Display, Georgia, serif" }}>Members</h2>
              <button
                type="button"
                onClick={() => {
                  setShowAddMember((v) => !v);
                  setMemberError(null);
                }}
                aria-expanded={showAddMember}
                style={{ border: "1px solid rgba(26,18,8,0.12)", background: "#fffaf6", color: "#1a1208", borderRadius: 999, padding: "6px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
              >
                {showAddMember ? "Close" : "+ Add people"}
              </button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {group.members.map((m) => (
                <span key={m} style={{ padding: "8px 10px", borderRadius: 999, background: "#FBF5EF", border: "1px solid rgba(26,18,8,0.06)", fontSize: 13, color: "#3b2a1f" }}>{m}</span>
              ))}
            </div>
            {showAddMember && (
              <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void addMemberByName(memberQuery);
                  }}
                  style={{ display: "flex", gap: 8 }}
                >
                  <input
                    type="text"
                    value={memberQuery}
                    onChange={(event) => {
                      setMemberQuery(event.target.value);
                      setMemberError(null);
                    }}
                    placeholder="Name or phone number"
                    aria-label="Add member by name"
                    style={{ flex: 1, minWidth: 0, padding: "10px 12px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.16)", fontSize: 14, background: "#fff" }}
                  />
                  <button
                    type="submit"
                    disabled={memberBusy || !memberQuery.trim()}
                    style={{ border: "none", background: memberQuery.trim() && !memberBusy ? "#0b1444" : "#c9c2ba", color: "#fff", borderRadius: 12, padding: "10px 14px", fontSize: 13, fontWeight: 700, cursor: memberQuery.trim() && !memberBusy ? "pointer" : "default" }}
                  >
                    {memberBusy ? "Adding…" : "Add"}
                  </button>
                </form>
                {memberError && (
                  <p style={{ margin: 0, fontSize: 12, color: "#b04a3a" }} role="alert">{memberError}</p>
                )}
                {memberResults.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>On Evenly</p>
                    {memberResults
                      .filter((user) => !group.members.some((m) => m.toLowerCase() === (user.full_name ?? "").toLowerCase()))
                      .map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => void addRegisteredMember(user)}
                          disabled={memberBusy}
                          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 12px", borderRadius: 12, border: "1px solid rgba(217,108,74,0.18)", background: "#FFF8F1", color: "#1a1208", fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "left" }}
                        >
                          <span>{user.full_name ?? "Evenly user"}</span>
                          <span style={{ fontSize: 12, color: "#9a6a52", fontWeight: 700 }}>Add</span>
                        </button>
                      ))}
                  </div>
                )}
                <p style={{ margin: 0, fontSize: 11, color: "#8b7d72", lineHeight: 1.45 }}>
                  Pick someone on Evenly to add them to the group, or add a name for a person who isn’t on Evenly yet.
                </p>
              </div>
            )}
          </section>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 18 }}>
            <div style={{ padding: "14px 12px", borderRadius: 16, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
              <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a", fontWeight: 600 }}>Total spent</p>
              <p style={{ margin: "6px 0 0", fontSize: 20, color: "#1a1208", fontWeight: 800 }}>{inr(totalSpent)}</p>
            </div>
            <div style={{ padding: "14px 12px", borderRadius: 16, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
              <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a", fontWeight: 600 }}>You’re owed</p>
              <p style={{ margin: "6px 0 0", fontSize: 20, color: "#1a1208", fontWeight: 800 }}>{inr(youAreOwed)}</p>
            </div>
            <div style={{ padding: "14px 12px", borderRadius: 16, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
              <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a", fontWeight: 600 }}>You owe</p>
              <p style={{ margin: "6px 0 0", fontSize: 20, color: "#1a1208", fontWeight: 800 }}>{inr(youOwe)}</p>
            </div>
          </div>

          <section style={{ marginTop: 18, background: "#fff", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 18, padding: 16 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontFamily: "Playfair Display, Georgia, serif" }}>Add / split money</h2>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "#6b5a4a" }}>Enter an amount to split between {membersCount} people.</p>
            <label style={{ display: "block", marginTop: 14 }}>
              <span style={{ display: "block", fontSize: 12, color: "#6b5a4a", marginBottom: 6 }}>Amount</span>
              <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(28,43,74,0.16)", fontSize: 15, boxSizing: "border-box", background: "#fff" }} />
            </label>
            <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 12, background: "#FBF5EF", display: "flex", justifyContent: "space-between", gap: 10, fontSize: 14 }}>
              <span style={{ color: "#6b5a4a" }}>Split between</span>
              <strong>{membersCount} people{validAmount ? ` · ${inr(perPerson)} each` : ""}</strong>
            </div>
            <p style={{ margin: "10px 0 0", fontSize: 12, color: "#7a6a5a" }}>Members: {group.members.join(", ")}</p><p style={{ margin: "6px 0 0", fontSize: 11, color: "#8b7d72" }}>Only your own owed/owe summary is shown on this device.</p>
            <button type="button" disabled={!validAmount} onClick={addExpense} style={{ marginTop: 14, width: "100%", padding: "14px 16px", borderRadius: 14, border: "none", background: validAmount ? "#0b1444" : "#c9c2ba", color: "#fff", fontSize: 14, fontWeight: 700, cursor: validAmount ? "pointer" : "default" }}>
              Add expense
            </button>
            {notice && <p style={{ margin: "10px 0 0", fontSize: 13, color: "#4a7a5a" }}>{notice}</p>}
          </section>

          <section style={{ marginTop: 18 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontFamily: "Playfair Display, Georgia, serif" }}>Expenses</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
              {groupSplits.length === 0 ? (
                <div style={{ padding: "14px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                  <p style={{ margin: 0, fontSize: 13, color: "#7a6a5a" }}>No expenses added yet.</p>
                </div>
              ) : (
                groupSplits.map((sp) => (
                  <div key={sp.id} style={{ padding: "12px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)", display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#1a1208" }}>{sp.title}</p>
                      <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a" }}>{sp.meta}</p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#1a1208" }}>{inr(sp.amount)}</p>
                      <p style={{ margin: "4px 0 0", fontSize: 12, color: sp.delta >= 0 ? "#5a7a5a" : "#9a6a52" }}>
                        {sp.delta >= 0
                          ? `You get back ${inr(sp.delta)}`
                          : `${sp.paidByName && sp.paidByName !== "You" && sp.paidByName !== "Someone else" ? `You owe ${sp.paidByName}` : "You owe"} ${inr(Math.abs(sp.delta))}`}
                      </p>
                      {sp.delta < 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setUpiTarget({
                              title: sp.title,
                              amount: Math.abs(sp.delta),
                              note: `Evenly: ${sp.title}`,
                              splitId: sp.id,
                              payeeVpa: sp.paidByUpiVpa ?? undefined,
                              payeeName:
                                sp.paidByName && sp.paidByName !== "You" && sp.paidByName !== "Someone else"
                                  ? sp.paidByName
                                  : undefined,
                            })
                          }
                          style={{ marginTop: 6, border: "1px solid rgba(26,18,8,0.12)", background: "#fffaf6", color: "#1a1208", borderRadius: 999, padding: "6px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                        >
                          Pay now
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}
      <UpiAppPicker
        open={!!upiTarget}
        target={upiTarget}
        onClose={() => setUpiTarget(null)}
        onRecordPaid={recordUpiPaid}
        showToast={(message) => { setNotice(message); setTimeout(() => setNotice(null), 2200); }}
      />
    </main>
  );
}

export default function GroupPage() {
  return (
    <Suspense fallback={<main style={{ minHeight: "100vh", background: "#F7F1EA", padding: 24 }}>Loading...</main>}>
      <GroupPageInner />
    </Suspense>
  );
}
