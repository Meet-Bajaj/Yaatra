"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2, Home, Briefcase, MapPin } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Input } from "@/components/ui/input";
import { AddressAutocomplete } from "@/components/maps/address-autocomplete";
import { EmptyState } from "@/components/ui/empty-state";

interface SavedPlace {
  id: string;
  label: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
}

const iconMap: Record<string, typeof Home> = {
  Home,
  Work: Briefcase,
  Office: Briefcase,
};

export default function PlacesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newName, setNewName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newCoords, setNewCoords] = useState<{ lat: number; lng: number } | null>(null);

  const { data: places = [], isLoading } = useQuery({
    queryKey: ["places"],
    queryFn: async () => {
      try {
        const res = await api.get(API.users.places);
        const data = res.data;
        return (Array.isArray(data) ? data : []) as SavedPlace[];
      } catch {
        return [];
      }
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: { label: string; name: string; address: string; lat: number; lng: number }) =>
      api.post(API.users.places, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["places"] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(API.users.placeById(id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["places"] }),
  });

  const resetForm = () => {
    setShowAdd(false);
    setNewLabel("");
    setNewName("");
    setNewAddress("");
    setNewCoords(null);
  };

  const handleSave = () => {
    if (!newName.trim() || !newAddress || !newCoords) return;
    createMutation.mutate({
      label: newLabel.trim() || newName.trim(),
      name: newName.trim(),
      address: newAddress,
      lat: newCoords.lat,
      lng: newCoords.lng,
    });
  };

  const getIcon = (label: string) => iconMap[label] || MapPin;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Back to profile"
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-semibold text-white">Saved Places</h1>
        </div>
        <Button type="button" size="sm" onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" /> Add place
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 animate-shimmer rounded-xl" />
          ))}
        </div>
      ) : places.length > 0 ? (
        <div className="space-y-2">
          {places.map((place) => {
            const Icon = getIcon(place.label);
            return (
              <div
                key={place.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.07] text-white/70 shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{place.name}</p>
                  <p className="text-xs text-white/55 truncate">{place.address}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${place.name}`}
                  onClick={() => deleteMutation.mutate(place.id)}
                  disabled={deleteMutation.isPending}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/45 hover:bg-red-500/10 hover:text-red-400 transition-colors disabled:opacity-50 touch-target shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No saved places"
          description="Save Home or Work to pick destinations faster when booking."
          action={
            <Button type="button" size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" /> Add place
            </Button>
          }
        />
      )}

      <BottomSheet open={showAdd} onClose={resetForm} title="Add place">
        <div className="space-y-3.5">
          <Input
            label="Label"
            placeholder="e.g. Home, Work"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <Input
            label="Place name"
            placeholder="e.g. Tech Park"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <div>
            <span className="mb-1.5 block text-sm font-medium text-white/80">Address</span>
            <AddressAutocomplete
              value={newAddress}
              onChange={setNewAddress}
              onPlaceSelect={(place) => {
                setNewAddress(place.address);
                setNewCoords({ lat: place.lat, lng: place.lng });
              }}
              placeholder="Search address"
            />
          </div>
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={createMutation.isPending}
            onClick={handleSave}
            disabled={!newName.trim() || !newAddress || !newCoords}
          >
            Save Place
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
