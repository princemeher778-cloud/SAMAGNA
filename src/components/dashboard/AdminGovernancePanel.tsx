"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";

type TabId = "requests" | "assignments" | "audit";

interface AdminRequestRow {
  id: string;
  requestCode: string;
  status: string;
  requestedScopeType: string;
  requestedScopeEntityId: string | null;
  organisationName: string | null;
  justification: string;
  rejectionReason: string | null;
  createdAt: string;
  applicant: {
    id: string;
    userCode: string;
    fullName: string;
    email: string | null;
    accountStatus: string;
  };
  requestedRole: {
    id: string;
    roleCode: string;
    displayName: string;
  };
}

interface AdminUserRow {
  id: string;
  userCode: string;
  fullName: string;
  email: string | null;
  accountStatus: string;
  roleAssignments: Array<{
    id: string;
    role: { roleCode: string; displayName: string };
    scopes: Array<{ id: string; scopeType: string; scopeEntityId: string }>;
  }>;
}

interface AuditLogRow {
  id: string;
  actorUserId: string;
  actorRoleCode: string;
  portalCode: string;
  actionType: string;
  entityType: string;
  entityId: string | null;
  occurredAt: string;
  eventHash: string;
}

export function AdminGovernancePanel() {
  const [activeTab, setActiveTab] = useState<TabId>("requests");
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const [requests, setRequests] = useState<AdminRequestRow[]>([]);
  const [assignments, setAssignments] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      if (activeTab === "requests") {
        const params = new URLSearchParams({ status: statusFilter });
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        const res = await fetch(`/api/admin/role-requests?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Unable to load role requests.");
          return;
        }
        setRequests(data.items ?? []);
      } else if (activeTab === "assignments") {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        const res = await fetch(`/api/admin/assignments?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Unable to load user assignments.");
          return;
        }
        setAssignments(data.items ?? []);
      } else {
        const res = await fetch("/api/admin/audit-logs");
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Unable to load audit logs.");
          return;
        }
        setAuditLogs(data.items ?? []);
      }
      setError(null);
    } catch {
      setError("Network error while loading governance data.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, searchQuery]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        if (activeTab === "requests") {
          const params = new URLSearchParams({ status: statusFilter });
          if (searchQuery.trim()) params.set("q", searchQuery.trim());
          const res = await fetch(`/api/admin/role-requests?${params.toString()}`);
          const data = await res.json();
          if (!active) return;
          if (!res.ok) {
            setError(data.error ?? "Unable to load role requests.");
          } else {
            setError(null);
            setRequests(data.items ?? []);
          }
        } else if (activeTab === "assignments") {
          const params = new URLSearchParams();
          if (searchQuery.trim()) params.set("q", searchQuery.trim());
          const res = await fetch(`/api/admin/assignments?${params.toString()}`);
          const data = await res.json();
          if (!active) return;
          if (!res.ok) {
            setError(data.error ?? "Unable to load user assignments.");
          } else {
            setError(null);
            setAssignments(data.items ?? []);
          }
        } else {
          const res = await fetch("/api/admin/audit-logs");
          const data = await res.json();
          if (!active) return;
          if (!res.ok) {
            setError(data.error ?? "Unable to load audit logs.");
          } else {
            setError(null);
            setAuditLogs(data.items ?? []);
          }
        }
      } catch {
        if (active) setError("Network error while loading governance data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [activeTab, statusFilter, searchQuery]);

  const handleApprove = async (req: AdminRequestRow) => {
    setBusyId(req.id);
    setActionBanner(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/role-requests/${req.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to approve request.");
        return;
      }
      setActionBanner(`Approved ${req.requestCode} for ${req.applicant.fullName}.`);
      await loadData();
    } catch {
      setError("Network error while approving request.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (reqId: string) => {
    if (rejectionReason.trim().length < 5) {
      setError("Please enter a rejection reason of at least 5 characters.");
      return;
    }
    setBusyId(reqId);
    setActionBanner(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/role-requests/${reqId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rejectionReason: rejectionReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to reject request.");
        return;
      }
      setRejectingId(null);
      setRejectionReason("");
      setActionBanner("Role request rejected and logged.");
      await loadData();
    } catch {
      setError("Network error while rejecting request.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAccountStatus = async (user: AdminUserRow) => {
    const nextStatus = user.accountStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setBusyId(user.id);
    setActionBanner(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/assignments/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountStatus: nextStatus,
          reason: `Administrative status update to ${nextStatus}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to update account status.");
        return;
      }
      setActionBanner(`${user.fullName} status updated to ${nextStatus}.`);
      await loadData();
    } catch {
      setError("Network error while updating account status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-labelledby="governance-panel-heading"
      className="rounded-xl border border-sage-border bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-warm-border pb-4 sm:flex-row sm:items-center">
        <div>
          <h2
            id="governance-panel-heading"
            className="font-display text-xl font-semibold text-forest-950"
          >
            IAM Governance &amp; Audit Console
          </h2>
          <p className="text-xs text-earth-600">
            Live PostgreSQL role requests, scoped user assignments, and append-only audit logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "requests", label: "Role Requests", Icon: ShieldCheck },
              { id: "assignments", label: "User Assignments", Icon: Users },
              { id: "audit", label: "Audit Logs", Icon: ClipboardList },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? "bg-forest-900 text-cream-50"
                  : "border border-warm-border bg-cream-50 text-forest-900 hover:bg-leaf-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab !== "audit" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, or code..."
              className="w-full rounded-xl border border-warm-border bg-cream-50/40 py-2 pl-9 pr-3 text-xs text-forest-950 focus:border-leaf-600 focus:bg-white focus:outline-none"
            />
          </div>

          {activeTab === "requests" && (
            <div className="flex flex-wrap gap-1.5">
              {["PENDING", "APPROVED", "REJECTED", "ALL"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === st
                      ? "bg-leaf-100 text-forest-950 ring-1 ring-sage-border"
                      : "text-earth-700 hover:bg-cream-50"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {actionBanner && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-sage-border bg-leaf-100/70 p-3 text-xs font-semibold text-forest-950"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-700" />
          {actionBanner}
        </div>
      )}

      {loading ? (
        <div className="mt-6 flex items-center gap-2 text-xs text-earth-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading records...
        </div>
      ) : activeTab === "requests" ? (
        requests.length === 0 ? (
          <p className="mt-6 rounded-xl border border-warm-border bg-cream-50 p-4 text-xs text-earth-600">
            No role requests found for this filter.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-warm-border bg-cream-50/50 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-forest-950">
                        {req.requestCode}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-forest-900 ring-1 ring-warm-border">
                        {req.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-forest-950">
                      {req.applicant.fullName}{" "}
                      <span className="font-normal text-earth-600">
                        ({req.applicant.email ?? req.applicant.userCode})
                      </span>
                    </p>
                    <p className="mt-0.5 text-earth-700">
                      Requested:{" "}
                      <strong className="font-mono">{req.requestedRole.roleCode}</strong>{" "}
                      &bull; Scope: <span className="font-mono">{req.requestedScopeType}</span>
                    </p>
                    <p className="mt-1 text-earth-700">{req.justification}</p>
                    {req.rejectionReason && (
                      <p className="mt-1.5 text-red-800">
                        Rejection reason: {req.rejectionReason}
                      </p>
                    )}
                  </div>

                  {req.status === "PENDING" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => void handleApprove(req)}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-900 px-3.5 py-2 text-xs font-semibold text-cream-50 hover:bg-leaf-600 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => {
                          setRejectingId(req.id);
                          setRejectionReason("");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>

                {rejectingId === req.id && (
                  <div className="mt-3 flex flex-col gap-2 border-t border-warm-border pt-3 sm:flex-row">
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter required rejection reason..."
                      className="w-full rounded-xl border border-warm-border bg-white px-3 py-2 text-xs text-forest-950"
                    />
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleRejectSubmit(req.id)}
                      className="shrink-0 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : activeTab === "assignments" ? (
        assignments.length === 0 ? (
          <p className="mt-6 rounded-xl border border-warm-border bg-cream-50 p-4 text-xs text-earth-600">
            No user assignments found.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-warm-border text-[11px] font-bold uppercase tracking-wider text-earth-600">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Active Role</th>
                  <th className="py-2.5 pr-4">Scopes</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-border">
                {assignments.map((u) => {
                  const activeRole = u.roleAssignments[0];
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-forest-950">{u.fullName}</p>
                        <p className="text-earth-600">{u.email ?? u.userCode}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold text-forest-900">
                        {activeRole ? activeRole.role.roleCode : "UNASSIGNED"}
                      </td>
                      <td className="py-3 pr-4">
                        {activeRole?.scopes.length
                          ? activeRole.scopes.map((s) => s.scopeType).join(", ")
                          : "—"}
                      </td>
                      <td className="py-3 pr-4 font-semibold">{u.accountStatus}</td>
                      <td className="py-3">
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void handleToggleAccountStatus(u)}
                          className="rounded-lg border border-warm-border bg-cream-50 px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-leaf-100 disabled:opacity-60"
                        >
                          {u.accountStatus === "ACTIVE" ? "Suspend" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : auditLogs.length === 0 ? (
        <p className="mt-6 rounded-xl border border-warm-border bg-cream-50 p-4 text-xs text-earth-600">
          No audit log entries recorded yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-warm-border text-[11px] font-bold uppercase tracking-wider text-earth-600">
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5 pr-4">Actor Role</th>
                <th className="py-2.5 pr-4">Entity</th>
                <th className="py-2.5">Hash Prefix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-border">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-earth-700">
                    {new Date(log.occurredAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-forest-950">
                    {log.actionType}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-earth-700">
                    {log.actorRoleCode}
                  </td>
                  <td className="py-2.5 pr-4 text-earth-700">{log.entityType}</td>
                  <td className="py-2.5 font-mono text-earth-600">
                    {log.eventHash.slice(0, 12)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
