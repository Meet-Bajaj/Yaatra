"use client";

import { useRef, useState } from "react";
import { Car, Plus, Trash2, Edit3, FileText, Upload, Check, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BottomSheet, ConfirmSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";

interface Vehicle {
  id: string;
  make: string;
  model: string;
  color: string;
  licensePlate: string;
  capacity: number;
}

interface KycDocument {
  id: string;
  type: string;
  status: string;
}

const docTypes = [
  { value: "AADHAAR", label: "Aadhaar Card", desc: "Government-issued identity" },
  { value: "DRIVING_LICENSE", label: "Driving License", desc: "Valid commercial or private license" },
  { value: "PAN", label: "PAN Card", desc: "Tax identification for payouts" },
] as const;

export default function DriverVehiclesPage() {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [plate, setPlate] = useState("");
  const [capacity, setCapacity] = useState(4);
  const [formError, setFormError] = useState("");

  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [docError, setDocError] = useState("");
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.vehicles);
        return (Array.isArray(res.data) ? res.data : []) as Vehicle[];
      } catch {
        return [];
      }
    },
  });

  const { data: me } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.me);
        return res.data as { kycDocuments?: KycDocument[] };
      } catch {
        return null;
      }
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: { make: string; model: string; color: string; licensePlate: string; capacity: number }) =>
      api.post(API.users.vehicles, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      resetForm();
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setFormError(err?.response?.data?.message || "Could not add vehicle. Please try again.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Vehicle> }) =>
      api.patch(API.users.vehicleById(id), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      resetForm();
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setFormError(err?.response?.data?.message || "Could not update vehicle.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(API.users.vehicleById(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      setDeleteTarget(null);
    },
  });

  const resetForm = () => {
    setShowAdd(false);
    setEditId(null);
    setMake("");
    setModel("");
    setColor("");
    setPlate("");
    setCapacity(4);
    setFormError("");
  };

  const handleSave = () => {
    if (!make.trim() || !model.trim() || !plate.trim()) {
      setFormError("Make, model, and license plate are required.");
      return;
    }
    const data = {
      make: make.trim(),
      model: model.trim(),
      color: color.trim(),
      licensePlate: plate.trim(),
      capacity,
    };
    if (editId) {
      updateMutation.mutate({ id: editId, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const startEdit = (vehicle: Vehicle) => {
    setEditId(vehicle.id);
    setMake(vehicle.make);
    setModel(vehicle.model);
    setColor(vehicle.color);
    setPlate(vehicle.licensePlate);
    setCapacity(vehicle.capacity);
    setFormError("");
    setShowAdd(true);
  };

  const handleDocUpload = async (docType: string, file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setDocError("Document must be smaller than 5 MB.");
      return;
    }
    setDocError("");
    setUploadingType(docType);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("docType", docType);
      await api.post(API.documents.list, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    } catch {
      setDocError(`Could not upload ${docType.replace("_", " ").toLowerCase()}. Please try again.`);
    } finally {
      setUploadingType(null);
    }
  };

  const uploadedDocs = me?.kycDocuments ?? [];

  return (
    <div className="animate-fade-in space-y-7">
      {/* Vehicles */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Vehicles &amp; KYC</h1>
            <p className="mt-0.5 text-sm text-white/60">Manage registered vehicles and verification documents</p>
          </div>
          <Button type="button" size="sm" onClick={() => { resetForm(); setShowAdd(true); }}>
            <Plus className="h-4 w-4" /> Add vehicle
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1].map((i) => (
              <div key={i} className="h-20 animate-shimmer rounded-2xl" />
            ))}
          </div>
        ) : vehicles.length > 0 ? (
          <div className="space-y-2.5">
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0a0a0c] p-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white/70 shrink-0">
                  <Car className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {vehicle.make} {vehicle.model}
                  </p>
                  <p className="text-xs text-white/60 tabular-nums">
                    {vehicle.color ? `${vehicle.color} · ` : ""}
                    <span className="font-mono">{vehicle.licensePlate}</span> · {vehicle.capacity} seats
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit ${vehicle.make} ${vehicle.model}`}
                    onClick={() => startEdit(vehicle)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white transition-colors touch-target"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${vehicle.make} ${vehicle.model}`}
                    onClick={() => setDeleteTarget(vehicle)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-red-300/80 hover:bg-red-500/15 hover:text-red-300 transition-colors touch-target"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Car className="h-6 w-6" />}
            title="No vehicles added"
            description="Add your car details to offer carpool seats or go online."
            action={
              <Button type="button" size="sm" onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4" /> Add your first vehicle
              </Button>
            }
          />
        )}
      </section>

      {/* KYC Documents */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-white">KYC Verification</h2>
          <p className="mt-0.5 text-xs text-white/60">
            Upload your ID and driving license for verification (PDF or image, max 5 MB).
          </p>
        </div>

        {docError && (
          <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {docError}
          </p>
        )}

        <div className="space-y-2.5">
          {docTypes.map((doc) => {
            const existing = uploadedDocs.find((d) => d.type === doc.value);
            const isUploading = uploadingType === doc.value;
            return (
              <div
                key={doc.value}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0a0c] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-white/65 shrink-0">
                    {existing?.status === "PASSED" ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-white">{doc.label}</p>
                      {existing && (
                        <Badge
                          variant={
                            existing.status === "PASSED"
                              ? "success"
                              : existing.status === "FAILED"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {existing.status}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-white/55 truncate">{doc.desc}</p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isUploading}
                  onClick={() => fileRefs.current[doc.value]?.click()}
                >
                  {isUploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {existing ? "Replace" : "Upload"}
                </Button>

                <input
                  ref={(el) => {
                    fileRefs.current[doc.value] = el;
                  }}
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleDocUpload(doc.value, e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            );
          })}
        </div>
      </section>

      <BottomSheet open={showAdd} onClose={resetForm} title={editId ? "Edit vehicle" : "Add vehicle"}>
        <div className="space-y-3.5">
          {formError && (
            <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Make"
              placeholder="e.g. Maruti"
              value={make}
              onChange={(e) => setMake(e.target.value)}
            />
            <Input
              label="Model"
              placeholder="e.g. Swift"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Color"
              placeholder="e.g. White"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
            <Input
              label="License plate"
              placeholder="MH 01 AB 1234"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
            />
          </div>
          <Input
            label="Seat capacity"
            type="number"
            min={2}
            max={6}
            value={capacity.toString()}
            onChange={(e) => setCapacity(parseInt(e.target.value, 10) || 4)}
          />
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={createMutation.isPending || updateMutation.isPending}
            onClick={handleSave}
            disabled={!make.trim() || !model.trim() || !plate.trim()}
          >
            {editId ? "Save Changes" : "Add Vehicle"}
          </Button>
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        title="Remove vehicle"
        description={`Remove ${deleteTarget?.make} ${deleteTarget?.model} (${deleteTarget?.licensePlate}) from your account?`}
        confirmLabel="Remove vehicle"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
