'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { useNetwork } from '@/context/network-context';

interface AddPipelineDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSource?: string;
  defaultTarget?: string;
}

function AddPipelineForm({
  onOpenChange,
  defaultSource,
  defaultTarget,
}: Omit<AddPipelineDialogProps, 'open'>) {
  const { nodes, addPipeline } = useNetwork();

  const [source, setSource] = useState(defaultSource ?? nodes[0]?.id ?? '');
  const [target, setTarget] = useState(
    defaultTarget ?? nodes[1]?.id ?? nodes[0]?.id ?? ''
  );
  const [length, setLength] = useState('2.0');
  const [capacity, setCapacity] = useState('45');
  const [diameterMm, setDiameterMm] = useState('600');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLength = Math.max(0.1, Number(length) || 1.5);
    const parsedCapacity = Math.max(1, Number(capacity) || 40);
    const parsedDiameter = Math.max(100, Number(diameterMm) || 500);

    const created = addPipeline({
      source,
      target,
      length: Number(parsedLength.toFixed(1)),
      capacity: Math.round(parsedCapacity),
      diameterMm: Math.round(parsedDiameter),
      status: 'active',
      lastMaintenance: new Date().toISOString().slice(0, 10),
      maintenanceNotes: notes.trim() || 'Commissioned via Simulator.',
    });

    if (created) {
      onOpenChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Source Node
          </label>
          <Select value={source} onChange={(e) => setSource(e.target.value)}>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} — {n.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Destination Node
          </label>
          <Select value={target} onChange={(e) => setTarget(e.target.value)}>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} — {n.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Length (km)
          </label>
          <Input
            type="number"
            step="0.1"
            min="0.1"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Capacity (MLD)
          </label>
          <Input
            type="number"
            min="1"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Diameter (mm)
          </label>
          <Input
            type="number"
            min="100"
            step="50"
            value={diameterMm}
            onChange={(e) => setDiameterMm(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[#18283A]">
          Engineering Notes
        </label>
        <Input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional valve / pressure specification..."
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button type="submit">Add Pipeline</Button>
      </DialogFooter>
    </form>
  );
}

export function AddPipelineDialog({
  open,
  onOpenChange,
  defaultSource,
  defaultTarget,
}: AddPipelineDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Commission New Pipeline</DialogTitle>
          <DialogDescription>
            Connect two infrastructure nodes to expand distribution capacity or add redundancy.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <AddPipelineForm
            key={`${defaultSource ?? ''}-${defaultTarget ?? ''}`}
            onOpenChange={onOpenChange}
            defaultSource={defaultSource}
            defaultTarget={defaultTarget}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
