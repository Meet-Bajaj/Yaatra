"use client";

import { useState } from "react";
import { Check, X, FileText, Eye, ChevronDown, ChevronUp } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { BottomSheet } from "@/components/ui/bottom-sheet";

interface DocUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

interface DocEntry {
  id: string;
  userId: string;
  type: string;
  s3Key?: string;
  status: string;
  rejectionReason?: string | null;
  uploadedAt?: string;
  verifiedAt?: string;
  user?: DocUser;
}

interface UserDocs {
  user: DocUser;
  docs: DocEntry[];
  expanded: boolean;
}

const PAGE_SIZE = 20;

const docTypeLabels: Record<string, string> = {
  AADHAAR: "Aadhaar Card",
  DRIVING_LICENSE: "Driving License",
  PAN: "PAN Card",
};

export default function AdminVerificationPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<DocEntry | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState("");
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());

  const skip = page * PAGE_SIZE;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-docs-queue", skip],
    queryFn: async () => {
      try {
        const params = new URLSearchParams();
        params.set("skip", String(skip));
        params.set("take", String(PAGE_SIZE));
        const res = await api.get(`${API.admin.docsQueue}?${params.toString()}`);
        const raw = res.data;
        const list = Array.isArray(raw) ? raw : raw?.documents ?? [];
        const total = raw?.total ?? list.length;
        return { documents: list as DocEntry[], total };
      } catch {
        return { documents: [] as DocEntry[], total: 0 };
      }
    },
  });

  const documents = data?.documents ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const hasNext = skip + PAGE_SIZE < total;
  const hasPrev = page > 0;

  const groupedByUser: UserDocs[] = [];
  const userMap = new Map<string, UserDocs>();
  for (const doc of documents) {
    const uid = doc.userId;
    if (!userMap.has(uid)) {
      const entry: UserDocs = {
        user: doc.user || { id: uid, name: "Unknown", phone: "" },
        docs: [],
        expanded: expandedUsers.has(uid),
      };
      userMap.set(uid, entry);
      groupedByUser.push(entry);
    }
    userMap.get(uid)!.docs.push(doc);
  }

  const verifyMutation = useMutation({
    mutationFn: ({ id, action, rejectionReason }: { id: string; action: string; rejectionReason?: string }) =>
      api.patch(API.admin.verifyDoc(id), { action, rejectionReason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-docs-queue"] });
      setSelectedDoc(null);
      setRejectReason("");
    },
  });

  const handleReject = () => {
    if (!selectedDoc) return;
    verifyMutation.mutate({
      id: selectedDoc.id,
      action: "FAILED",
      rejectionReason: rejectReason.trim() || "Document does not meet requirements",
    });
  };

  const handlePreview = async (doc: DocEntry) => {
    try {
      const res = await api.get(API.admin.docUrl(doc.id));
      setPreviewUrl(res.data.url);
      setPreviewName(`${doc.user?.name || "User"} · ${docTypeLabels[doc.type] || doc.type}`);
    } catch {
      setPreviewUrl(null);
    }
  };

  const toggleUserExpand = (userId: string) => {
    setExpandedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Document Verification</h1>
        <span className="text-xs text-white/60 tabular-nums">{total} in queue</span>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-shimmer rounded-2xl" />
          ))}
        </div>
      ) : groupedByUser.length > 0 ? (
        <>
          <div className="space-y-3">
            {groupedByUser.map((group) => (
              <div key={group.user.id} className="rounded-2xl border border-white/10 bg-[#0a0a0c] overflow-hidden">
                <button
                  type="button"
                  aria-expanded={group.expanded}
                  onClick={() => toggleUserExpand(group.user.id)}
                  className="flex w-full items-center gap-3 p-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer touch-target"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white shrink-0">
                    {group.user.name?.[0] || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{group.user.name}</p>
                    <p className="text-xs text-white/60 tabular-nums truncate">
                      {group.user.phone}
                      {group.user.email ? ` · ${group.user.email}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="warning">
                      {group.docs.length} doc{group.docs.length > 1 ? "s" : ""}
                    </Badge>
                    {group.expanded ? (
                      <ChevronUp className="h-4 w-4 text-white/50" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-white/50" />
                    )}
                  </div>
                </button>

                {group.expanded && (
                  <div className="border-t border-white/[0.08]">
                    {group.docs.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] last:border-b-0 p-4"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-white/60 shrink-0">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white">
                            {docTypeLabels[doc.type] || doc.type}
                          </p>
                          <p className="text-xs text-white/50 tabular-nums truncate">
                            {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : ""}
                            {doc.s3Key ? ` · ${doc.s3Key.split("/").pop()}` : ""}
                          </p>
                        </div>

                        <Badge
                          variant={
                            doc.status === "PENDING"
                              ? "warning"
                              : doc.status === "PASSED"
                                ? "success"
                                : "destructive"
                          }
                        >
                          {doc.status}
                        </Badge>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {doc.s3Key && (
                            <button
                              type="button"
                              aria-label="Preview document"
                              onClick={() => handlePreview(doc)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white transition-colors touch-target"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )}

                          {doc.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                aria-label="Reject document"
                                onClick={() => {
                                  setSelectedDoc(doc);
                                  setRejectReason("");
                                }}
                                disabled={verifyMutation.isPending}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors touch-target disabled:opacity-50"
                              >
                                <X className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Approve document"
                                onClick={() => verifyMutation.mutate({ id: doc.id, action: "PASSED" })}
                                disabled={verifyMutation.isPending}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-colors touch-target disabled:opacity-50"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>

                        {doc.status === "FAILED" && doc.rejectionReason && (
                          <p className="w-full text-xs text-red-300/85 pl-12">
                            Rejected: {doc.rejectionReason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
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
          icon={<FileText className="h-6 w-6" />}
          title="No documents waiting for review"
          description="Uploaded driver KYC documents appear here when pending approval."
        />
      )}

      <BottomSheet
        open={Boolean(selectedDoc)}
        onClose={() => {
          setSelectedDoc(null);
          setRejectReason("");
        }}
        title="Reject document"
      >
        <div className="space-y-4">
          <p className="text-sm text-white/65">
            Explain why {selectedDoc?.user?.name}&apos;s{" "}
            {docTypeLabels[selectedDoc?.type || ""] || selectedDoc?.type?.replace("_", " ")} could not be approved.
          </p>
          <div>
            <label htmlFor="reject-reason" className="mb-1.5 block text-sm font-medium text-white/80">
              Rejection reason
            </label>
            <textarea
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Image is blurry or document is expired..."
              className="h-24 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-white/15 resize-none"
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            className="w-full"
            size="lg"
            loading={verifyMutation.isPending}
            onClick={handleReject}
          >
            Confirm Rejection
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(previewUrl)}
        onClose={() => {
          setPreviewUrl(null);
          setPreviewName("");
        }}
        title={previewName}
      >
        <div className="flex flex-col items-center gap-4">
          {previewUrl ? (
            previewUrl.endsWith(".pdf") ? (
              <iframe
                src={previewUrl}
                className="h-[60vh] w-full rounded-xl border border-white/10"
                title="Document preview"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Document preview"
                className="max-h-[60vh] w-auto rounded-xl border border-white/10 object-contain"
              />
            )
          ) : (
            <div className="flex h-40 items-center justify-center text-sm text-white/55">
              Failed to load preview
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
