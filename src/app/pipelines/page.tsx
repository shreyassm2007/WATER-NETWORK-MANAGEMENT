'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpDown,
  CheckCircle2,
  Droplet,
  Edit3,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { useNetwork } from '@/context/network-context';
import { GeospatialImportPanel } from '@/components/data/geospatial-import-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AddPipelineDialog } from '@/components/simulator/add-pipeline-dialog';
import { cn } from '@/lib/utils';
import type { Pipeline, PipelineStatus } from '@/types/network';

type SortField = 'id' | 'length' | 'capacity' | 'status' | 'lastMaintenance';

export default function PipelinesPage() {
  const router = useRouter();
  const {
    currentDataset,
    nodes,
    pipelines,
    globalSearch,
    updatePipeline,
    deletePipeline,
    setPipelineStatus,
    setSelectedPipelineId,
    setSelectedNodeId,
  } = useNetwork();

  const [statusTab, setStatusTab] = useState<'all' | PipelineStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortAsc, setSortAsc] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingPipe, setEditingPipe] = useState<Pipeline | null>(null);
  const [editLength, setEditLength] = useState('');
  const [editCapacity, setEditCapacity] = useState('');
  const [editMaintDate, setEditMaintDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<PipelineStatus>('active');
  const [pipeToDelete, setPipeToDelete] = useState<Pipeline | null>(null);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const counts = useMemo(
    () => ({
      all: pipelines.length,
      active: pipelines.filter((p) => p.status === 'active').length,
      leaking: pipelines.filter((p) => p.status === 'leaking').length,
      blocked: pipelines.filter((p) => p.status === 'blocked').length,
      maintenance: pipelines.filter((p) => p.status === 'maintenance').length,
    }),
    [pipelines]
  );

  const filteredAndSorted = useMemo(() => {
    const q = (searchQuery || globalSearch).trim().toLowerCase();
    return pipelines
      .filter((p) => (statusTab === 'all' ? true : p.status === statusTab))
      .filter((p) => {
        if (!q) return true;
        const srcName = nodeMap.get(p.source)?.name.toLowerCase() ?? '';
        const dstName = nodeMap.get(p.target)?.name.toLowerCase() ?? '';
        return (
          p.id.toLowerCase().includes(q) ||
          p.source.toLowerCase().includes(q) ||
          p.target.toLowerCase().includes(q) ||
          srcName.includes(q) ||
          dstName.includes(q) ||
          p.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'length') cmp = a.length - b.length;
        else if (sortField === 'capacity')
          cmp = (a.capacity ?? -1) - (b.capacity ?? -1);
        else cmp = String(a[sortField]).localeCompare(String(b[sortField]));
        return sortAsc ? cmp : -cmp;
      });
  }, [
    pipelines,
    statusTab,
    searchQuery,
    globalSearch,
    nodeMap,
    sortField,
    sortAsc,
  ]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const openEditModal = (pipe: Pipeline) => {
    setEditingPipe(pipe);
    setEditLength(String(pipe.length));
    setEditCapacity(
      pipe.capacity !== null && pipe.capacity !== undefined
        ? String(pipe.capacity)
        : ''
    );
    setEditMaintDate(
      pipe.lastMaintenance === 'Not available' ? '' : pipe.lastMaintenance
    );
    setEditNotes(pipe.maintenanceNotes ?? '');
    setEditStatus(pipe.status);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPipe) return;
    if (editStatus !== editingPipe.status) {
      setPipelineStatus(editingPipe.id, editStatus, editNotes);
    }
    const parsedCap = editCapacity.trim()
      ? Math.max(1, Number(editCapacity) || 1)
      : null;

    updatePipeline(editingPipe.id, {
      length: Math.max(0.05, Number(editLength) || editingPipe.length),
      capacity: parsedCap,
      lastMaintenance: editMaintDate || 'Not available',
      maintenanceNotes: editNotes,
    });
    setEditingPipe(null);
  };

  const tabs: { key: 'all' | PipelineStatus; label: string; count: number }[] =
    [
      { key: 'all', label: 'All Pipelines', count: counts.all },
      { key: 'active', label: 'Active', count: counts.active },
      { key: 'leaking', label: 'Leaking', count: counts.leaking },
      { key: 'blocked', label: 'Blocked', count: counts.blocked },
      { key: 'maintenance', label: 'Maintenance', count: counts.maintenance },
    ];

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Pipeline Asset & Maintenance Registry</CardTitle>
              <Badge
                variant={
                  currentDataset.metadata.dataType === 'Simulated demo'
                    ? 'warning'
                    : 'success'
                }
              >
                {currentDataset.metadata.verificationStatus}
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Inspect, edit, filter, or simulate faults across {pipelines.length}{' '}
              segments. Missing operational fields display as &ldquo;Not available&rdquo;.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4 text-[#2475B9]" />
              Import KML / GeoJSON / CSV
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Pipeline
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-[10px] bg-[#F5F7FA] p-1 border border-[#E4EAF0]">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusTab(tab.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer',
                    statusTab === tab.key
                      ? 'bg-white text-[#18283A] shadow-2xs border border-[#E4EAF0]'
                      : 'text-[#718096] hover:text-[#18283A]'
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="rounded-full bg-[#F5F7FA] px-1.5 py-0.2 text-[10px] font-semibold text-[#18283A] tabular-nums">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by ID or location..."
                className="pl-8 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4EAF0]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-[0.04em] text-[#64748B] border-b border-[#E4EAF0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-[#18283A] cursor-pointer"
                    >
                      Pipeline ID
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('length')}
                      className="inline-flex items-center gap-1 hover:text-[#18283A] cursor-pointer"
                    >
                      Length
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('capacity')}
                      className="inline-flex items-center gap-1 hover:text-[#18283A] cursor-pointer"
                    >
                      Capacity
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-[#18283A] cursor-pointer"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('lastMaintenance')}
                      className="inline-flex items-center gap-1 hover:text-[#18283A] cursor-pointer"
                    >
                      Last Maint.
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EAF0] bg-white">
                {filteredAndSorted.map((pipe) => {
                  const srcName = nodeMap.get(pipe.source)?.name ?? pipe.source;
                  const dstName = nodeMap.get(pipe.target)?.name ?? pipe.target;

                  return (
                    <tr
                      key={pipe.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="px-4 py-3.5 font-bold text-[#18283A] tabular-nums">
                        {pipe.id}
                      </td>
                      <td className="px-4 py-3.5 text-[#18283A]">
                        <span className="font-medium">{srcName}</span>
                        <span className="ml-1.5 rounded bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#718096]">
                          {pipe.source}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#18283A]">
                        <span className="font-medium">{dstName}</span>
                        <span className="ml-1.5 rounded bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#718096]">
                          {pipe.target}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#18283A] tabular-nums">
                        {pipe.length} km
                      </td>
                      <td className="px-4 py-3.5 font-medium tabular-nums">
                        {pipe.capacity !== null &&
                        pipe.capacity !== undefined ? (
                          <span className="text-[#18283A]">
                            {pipe.capacity} MLD
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">Not available</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            pipe.status === 'active'
                              ? 'success'
                              : pipe.status === 'leaking'
                                ? 'warning'
                                : pipe.status === 'blocked'
                                  ? 'danger'
                                  : 'neutral'
                          }
                        >
                          {pipe.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-[#718096] tabular-nums">
                        {pipe.lastMaintenance}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {pipe.status === 'active' ? (
                            <>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      setPipelineStatus(pipe.id, 'leaking')
                                    }
                                    className="h-7 px-2"
                                  >
                                    <Droplet className="h-3.5 w-3.5 text-[#D99A32]" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Simulate leak</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      setPipelineStatus(pipe.id, 'blocked')
                                    }
                                    className="h-7 px-2"
                                  >
                                    <ShieldAlert className="h-3.5 w-3.5 text-[#D9534F]" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Simulate blockage
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      setPipelineStatus(pipe.id, 'maintenance')
                                    }
                                    className="h-7 px-2"
                                  >
                                    <Wrench className="h-3.5 w-3.5 text-[#718096]" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Mark for maintenance
                                </TooltipContent>
                              </Tooltip>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() =>
                                setPipelineStatus(pipe.id, 'active')
                              }
                              className="h-7 px-2.5 text-[11px]"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Restore
                            </Button>
                          )}

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedPipelineId(pipe.id);
                                  setSelectedNodeId(null);
                                  router.push('/simulator');
                                }}
                                className="h-7 px-2"
                              >
                                <MapPin className="h-3.5 w-3.5 text-[#2475B9]" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Locate in Simulator</TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditModal(pipe)}
                                className="h-7 px-2"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit pipeline</TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPipeToDelete(pipe)}
                                className="h-7 px-2 hover:border-[#D9534F] hover:text-[#D9534F]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Delete pipeline</TooltipContent>
                          </Tooltip>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAndSorted.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-xs text-[#718096]"
                    >
                      No pipelines match your current filter or search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <AddPipelineDialog open={addOpen} onOpenChange={setAddOpen} />

      {/* Geospatial Import Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Import Real-World Water Infrastructure Data
            </DialogTitle>
            <DialogDescription>
              Import KML, GeoJSON, CSV, or JSON files (e.g., OpenCity BWSSB water supply line layers). Preview and validate before loading.
            </DialogDescription>
          </DialogHeader>
          <GeospatialImportPanel
            onImportConfirmed={() => setImportOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editingPipe)}
        onOpenChange={(open) => !open && setEditingPipe(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Pipeline {editingPipe?.id}</DialogTitle>
            <DialogDescription>
              Update specifications, operational status, and maintenance record.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#18283A]">
                  Length (km)
                </label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={editLength}
                  onChange={(e) => setEditLength(e.target.value)}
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
                  placeholder="Not available"
                  value={editCapacity}
                  onChange={(e) => setEditCapacity(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#18283A]">
                  Status
                </label>
                <Select
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as PipelineStatus)
                  }
                >
                  <option value="active">Active</option>
                  <option value="leaking">Leaking</option>
                  <option value="blocked">Blocked</option>
                  <option value="maintenance">Maintenance</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#18283A]">
                  Last Maintenance
                </label>
                <Input
                  type="date"
                  value={editMaintDate}
                  onChange={(e) => setEditMaintDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#18283A]">
                Maintenance Notes
              </label>
              <Input
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingPipe(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pipeToDelete)}
        onOpenChange={(open) => !open && setPipeToDelete(null)}
        title={`Delete Pipeline ${pipeToDelete?.id}?`}
        description="Removing this pipeline will immediately update graph connectivity and route calculations."
        confirmLabel="Delete Pipeline"
        onConfirm={() => {
          if (pipeToDelete) deletePipeline(pipeToDelete.id);
        }}
      />
    </div>
  );
}
