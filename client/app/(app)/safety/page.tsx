"use client";

import { useState } from "react";
import { ShieldCheck, Phone, Plus, Trash2, AlertTriangle, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Input } from "@/components/ui/input";

interface EmergencyContact {
  phone: string;
  label: string;
}

interface MeSafetyData {
  emergencyContacts?: EmergencyContact[] | string;
  driverProfile?: {
    verificationStatus?: string;
    totalRating?: number | string;
    ratingCount?: number;
  } | null;
  kycDocuments?: Array<{ status: string }>;
}

export default function SafetyPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showAddContact, setShowAddContact] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [sosTriggered, setSosTriggered] = useState(false);

  const { data: meData, isLoading } = useQuery({
    queryKey: ["safety-me"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.me);
        return res.data as MeSafetyData;
      } catch {
        return null;
      }
    },
  });

  const contacts: EmergencyContact[] = (() => {
    const raw = meData?.emergencyContacts;
    if (!raw) return [];
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? (parsed as EmergencyContact[]) : [];
    } catch {
      return [];
    }
  })();

  const updateContactsMutation = useMutation({
    mutationFn: (nextContacts: EmergencyContact[]) =>
      api.put(API.users.emergencyContacts, { contacts: nextContacts }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["safety-me"] });
      setShowAddContact(false);
      setNewPhone("");
      setNewLabel("");
    },
  });

  const sosMutation = useMutation({
    mutationFn: () => api.post(API.safety.emergency),
    onSuccess: () => setSosTriggered(true),
  });

  const addContact = () => {
    if (!newPhone.trim() || !newLabel.trim()) return;
    updateContactsMutation.mutate([
      ...contacts,
      { phone: newPhone.trim(), label: newLabel.trim() },
    ]);
  };

  const removeContact = (phone: string) => {
    updateContactsMutation.mutate(contacts.filter((c) => c.phone !== phone));
  };

  const kycStatus =
    meData?.driverProfile?.verificationStatus ||
    (meData?.kycDocuments?.some((d) => d.status === "PASSED")
      ? "VERIFIED"
      : meData?.kycDocuments?.length
        ? "PENDING"
        : "UNVERIFIED");

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Safety</h1>

      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <ShieldCheck className="h-5 w-5 text-white/65" />
          <h2 className="text-sm font-semibold text-white">Trust profile</h2>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
          <div>
            <p className="text-lg font-semibold text-white">
              {meData?.driverProfile?.totalRating ? Number(meData.driverProfile.totalRating).toFixed(1) : "—"}
            </p>
            <p className="mt-0.5 text-xs text-white/55">Rating</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-white">
              {meData?.driverProfile?.ratingCount ?? contacts.length}
            </p>
            <p className="mt-0.5 text-xs text-white/55">
              {meData?.driverProfile ? "Trips rated" : "Contacts"}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white capitalize pt-1">
              {kycStatus.toLowerCase()}
            </p>
            <p className="mt-0.5 text-xs text-white/55">Verification</p>
          </div>
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">Emergency contacts</h2>
          <Button type="button" size="sm" variant="outline" onClick={() => setShowAddContact(true)}>
            <Plus className="h-3.5 w-3.5" /> Add contact
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 animate-shimmer rounded-xl" />
            ))}
          </div>
        ) : contacts.length > 0 ? (
          <div className="space-y-2">
            {contacts.map((contact) => (
              <div
                key={contact.phone}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70 shrink-0">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{contact.label}</p>
                  <p className="text-xs text-white/60 tabular-nums">{contact.phone}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${contact.label}`}
                  onClick={() => removeContact(contact.phone)}
                  disabled={updateContactsMutation.isPending}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/45 hover:bg-red-500/10 hover:text-red-400 transition-colors disabled:opacity-50 touch-target shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-white/[0.08] bg-[#0a0a0c] p-4 text-sm text-white/60">
            No emergency contacts added yet. Add someone to notify during SOS alerts.
          </p>
        )}
      </section>

      <button
        type="button"
        onClick={() => router.push("/safety/report")}
        className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left text-sm font-medium text-white/80 hover:bg-white/[0.04] hover:text-white transition-colors cursor-pointer touch-target"
      >
        <AlertTriangle className="h-4 w-4 text-white/55 shrink-0" />
        <span className="flex-1">Report a safety or trip issue</span>
        <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
      </button>

      {sosTriggered && (
        <div role="status" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          Emergency alert dispatched to your saved contacts and support.
        </div>
      )}

      <Button
        type="button"
        variant="destructive"
        size="lg"
        className="w-full"
        loading={sosMutation.isPending}
        onClick={() => {
          navigator.vibrate?.(200);
          sosMutation.mutate();
        }}
      >
        <AlertTriangle className="h-4 w-4" />
        Trigger Emergency SOS
      </Button>

      <BottomSheet
        open={showAddContact}
        onClose={() => setShowAddContact(false)}
        title="Add emergency contact"
      >
        <div className="space-y-3.5">
          <Input
            label="Name or relation"
            placeholder="e.g. Mom, Partner"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <Input
            label="Phone number"
            placeholder="9876543210"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            inputMode="numeric"
          />
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={updateContactsMutation.isPending}
            onClick={addContact}
            disabled={!newPhone.trim() || !newLabel.trim()}
          >
            Add Contact
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
