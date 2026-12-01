"use client";

import { useState } from "react";
import { Search, ChevronRight, Filter, X, LayoutList, LayoutGrid } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";

interface AdminUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: string;
  status: string;
  city?: string;
  gender?: string;
  createdAt?: string;
  driverProfile?: {
    verificationStatus?: string;
    totalRating?: string;
    ratingCount?: number;
  } | null;
}

type ViewMode = "list" | "grid";

const PAGE_SIZE = 20;

const roleOptions = ["RIDER", "DRIVER", "BOTH", "ADMIN"] as const;
const statusOptions = ["ACTIVE", "SUSPENDED", "PENDING"] as const;

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("list");

  const skip = page * PAGE_SIZE;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", search, roleFilter, statusFilter, skip],
    queryFn: async () => {
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (roleFilter) params.set("role", roleFilter);
        if (statusFilter) params.set("status", statusFilter);
        params.set("skip", String(skip));
        params.set("take", String(PAGE_SIZE));
        const res = await api.get(`${API.admin.users}?${params.toString()}`);
        const raw = res.data;
        const list = Array.isArray(raw) ? raw : raw?.users ?? [];
        const total = raw?.total ?? list.length;
        return { users: list as AdminUser[], total };
      } catch {
        return { users: [] as AdminUser[], total: 0 };
      }
    },
  });

  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const hasNext = skip + PAGE_SIZE < total;
  const hasPrev = page > 0;

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(API.admin.updateUserStatus(id), { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setSelectedUser(null);
    },
  });

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setPage(0);
  };

  const hasActiveFilters = Boolean(roleFilter || statusFilter);

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Users</h1>
        <span className="text-xs text-white/60 tabular-nums">{total} total</span>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
        <input
          type="search"
          aria-label="Search users"
          placeholder="Search by name, phone, or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-4 text-sm text-white placeholder:text-white/40 focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-white/15"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer touch-target",
              showFilters || hasActiveFilters
                ? "border-white/25 bg-white/10 text-white"
                : "border-white/10 bg-white/[0.04] text-white/65 hover:text-white"
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
            {hasActiveFilters && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] font-bold text-black tabular-nums">
                {[roleFilter, statusFilter].filter(Boolean).length}
              </span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/65 hover:text-white transition-colors cursor-pointer touch-target"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-0.5 rounded-xl border border-white/10 bg-white/[0.04] p-1">
          <button
            type="button"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
              viewMode === "list" ? "bg-white text-black" : "text-white/55 hover:text-white"
            )}
          >
            <LayoutList className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
              viewMode === "grid" ? "bg-white text-black" : "text-white/55 hover:text-white"
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3.5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/55">Role</p>
            <div className="flex flex-wrap gap-2">
              {roleOptions.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setRoleFilter(role === roleFilter ? "" : role);
                    setPage(0);
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    roleFilter === role
                      ? "bg-white text-black"
                      : "border border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25"
                  )}
                >
                  {role.charAt(0) + role.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/55">Status</p>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setStatusFilter(status === statusFilter ? "" : status);
                    setPage(0);
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    statusFilter === status
                      ? "bg-white text-black"
                      : "border border-white/10 bg-white/[0.04] text-white/65 hover:border-white/25"
                  )}
                >
                  {status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className={viewMode === "list" ? "space-y-2" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={cn("animate-shimmer rounded-xl", viewMode === "list" ? "h-16" : "h-32")}
            />
          ))}
        </div>
      ) : users.length > 0 ? (
        <>
          <div className={viewMode === "list" ? "space-y-2" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
            {users.map((u) =>
              viewMode === "list" ? (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUser(u)}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:border-white/20 hover:bg-white/[0.03] transition-colors cursor-pointer touch-target"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
                    {u.name?.[0] || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.name}</p>
                    <p className="text-xs text-white/60 truncate tabular-nums">
                      {u.phone}
                      {u.city ? ` · ${u.city}` : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <Badge variant={u.status === "ACTIVE" ? "success" : "destructive"}>
                      {u.status}
                    </Badge>
                    <p className="text-[11px] text-white/50">{u.role}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-white/40 shrink-0" />
                </button>
              ) : (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUser(u)}
                  className="flex flex-col items-start gap-3 rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 text-left hover:border-white/20 hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
                      {u.name?.[0] || "?"}
                    </div>
                    <Badge variant={u.status === "ACTIVE" ? "success" : "destructive"}>
                      {u.status}
                    </Badge>
                  </div>
                  <div className="min-w-0 w-full">
                    <p className="text-sm font-semibold text-white truncate">{u.name}</p>
                    <p className="text-xs text-white/60 truncate tabular-nums">{u.phone}</p>
                  </div>
                  <p className="text-xs text-white/50">{u.role}</p>
                </button>
              )
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPage((p) => p - 1)}
                disabled={!hasPrev}
              >
                Previous
              </Button>
              <span className="text-xs text-white/60 tabular-nums">
                Page {page + 1} of {totalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPage((p) => p + 1)}
                disabled={!hasNext}
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No users match your filters"
          description="Try clearing filters or searching by a different phone or name."
          action={
            hasActiveFilters || search ? (
              <Button type="button" size="sm" variant="outline" onClick={clearFilters}>
                Reset search
              </Button>
            ) : undefined
          }
        />
      )}

      <BottomSheet
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="User details"
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-lg font-semibold text-white shrink-0">
                {selectedUser.name?.[0] || "?"}
              </div>
              <div className="min-w-0">
                <p className="text-base font-semibold text-white">{selectedUser.name}</p>
                <p className="text-sm text-white/60 tabular-nums">{selectedUser.phone}</p>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <DetailRow label="Email" value={selectedUser.email || "—"} />
              <DetailRow label="Role" value={selectedUser.role} />
              <DetailRow label="Status" value={selectedUser.status} />
              <DetailRow label="City" value={selectedUser.city || "—"} />
              <DetailRow label="Gender" value={selectedUser.gender || "—"} />
              <DetailRow
                label="Joined"
                value={selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString() : "—"}
              />
              {selectedUser.driverProfile && (
                <>
                  <DetailRow
                    label="Driver verification"
                    value={selectedUser.driverProfile.verificationStatus || "—"}
                  />
                  <DetailRow
                    label="Rating"
                    value={`${selectedUser.driverProfile.totalRating || "0"} (${selectedUser.driverProfile.ratingCount || 0} trips)`}
                  />
                </>
              )}
            </div>

            {selectedUser.status === "ACTIVE" ? (
              <Button
                type="button"
                variant="destructive"
                size="lg"
                className="w-full"
                loading={statusMutation.isPending}
                onClick={() => statusMutation.mutate({ id: selectedUser.id, status: "SUSPENDED" })}
              >
                Suspend User
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                className="w-full"
                loading={statusMutation.isPending}
                onClick={() => statusMutation.mutate({ id: selectedUser.id, status: "ACTIVE" })}
              >
                Activate User
              </Button>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-white/55">{label}</span>
      <span className="text-sm text-white text-right">{value}</span>
    </div>
  );
}
