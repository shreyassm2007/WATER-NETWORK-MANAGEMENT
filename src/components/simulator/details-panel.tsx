'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplet,
  GitBranch,
  MapPin,
  Route,
  Save,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useNetwork } from '@/context/network-context';
import { findShortestPath, runBFS, runDFS } from '@/lib/graph';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input, Select } from '@/components/ui/input';
import type {
  NodeStatus,
  NodeType,
  Pipeline,
  PipelineStatus,
  WaterNode,
} from '@/types/network';

function PipelineInspector({
  pipeline,
  nodeMap,
  onClose,
}: {
  pipeline: Pipeline;
  nodeMap: Map<string, WaterNode>;
  onClose: () => void;
}) {
  const {
    analysis,
    setHighlightedRoute,
    updatePipeline,
    deletePipeline,
    setPipelineStatus,
  } = useNetwork();

  const [pipeLength, setPipeLength] = useState(String(pipeline.length));
  const [pipeCapacity, setPipeCapacity] = useState(
    pipeline.capacity !== null && pipeline.capacity !== undefined
      ? String(pipeline.capacity)
      : ''
  );
  const [pipeNotes, setPipeNotes] = useState(pipeline.maintenanceNotes ?? '');
  const [confirmDeletePipe, setConfirmDeletePipe] = useState(false);

  const srcNode = nodeMap.get(pipeline.source);
  const dstNode = nodeMap.get(pipeline.target);

  const statusBadge =
    pipeline.status === 'active' ? (
      <Badge variant="success">Active</Badge>
    ) : pipeline.status === 'leaking' ? (
      <Badge variant="warning">Leaking</Badge>
    ) : pipeline.status === 'blocked' ? (
      <Badge variant="danger">Blocked</Badge>
    ) : (
      <Badge variant="neutral">Maintenance</Badge>
    );

  const impactedNeighbourhoods = analysis.neighbourhoods.filter(
    (nh) =>
      nh.blockingPipelines.includes(pipeline.id) ||
      (!nh.connected && nh.normalRoute.pipelineIds.includes(pipeline.id))
  );

  const handleSavePipe = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCap = pipeCapacity.trim()
      ? Math.max(1, Number(pipeCapacity) || 1)
      : null;

    updatePipeline(pipeline.id, {
      length: Math.max(0.05, Number(pipeLength) || pipeline.length),
      capacity: parsedCap,
      maintenanceNotes: pipeNotes,
    });
  };

  const triggerStatus = (nextStatus: PipelineStatus) => {
    setPipelineStatus(pipeline.id, nextStatus);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex items-center justify-between border-b border-[#E4EAF0] px-4 py-3.5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Pipeline Inspector
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-base font-bold text-[#18283A]">
              {pipeline.id}
            </span>
            {statusBadge}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#718096] hover:bg-[#F5F7FA] hover:text-[#18283A]"
          aria-label="Close pipeline inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 p-4">
        <div className="rounded-[10px] border border-[#E4EAF0] bg-[#F5F7FA]/70 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#718096]">Source</span>
            <span className="font-semibold text-[#18283A] truncate max-w-[185px]">
              {srcNode?.name ?? pipeline.source} ({pipeline.source})
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#718096]">Destination</span>
            <span className="font-semibold text-[#18283A] truncate max-w-[185px]">
              {dstNode?.name ?? pipeline.target} ({pipeline.target})
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-[#E4EAF0] tabular-nums">
            <div>
              <div className="text-[10px] text-[#718096]">Length</div>
              <div className="text-xs font-semibold text-[#18283A]">
                {pipeline.length} km
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#718096]">Capacity</div>
              <div className="text-xs font-semibold text-[#18283A]">
                {pipeline.capacity !== null ? `${pipeline.capacity} MLD` : 'Not available'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#718096]">Diameter</div>
              <div className="text-xs font-semibold text-[#18283A]">
                {pipeline.diameterMm ? `${pipeline.diameterMm} mm` : 'Not available'}
              </div>
            </div>
          </div>
          <div className="pt-1.5 border-t border-[#E4EAF0] flex items-center justify-between text-[11px]">
            <span className="text-[#718096]">Data Origin</span>
            <span className="font-medium text-[#18283A] truncate max-w-[175px]">
              {pipeline.dataSource ?? 'Simulated Demo Data'}
            </span>
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold text-[#18283A]">
            Simplified Disruption Simulation
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant={pipeline.status === 'leaking' ? 'warning' : 'outline'}
              onClick={() => triggerStatus('leaking')}
              className="justify-start text-xs"
            >
              <Droplet className="h-3.5 w-3.5 text-[#D99A32]" />
              Mark Leaking
            </Button>
            <Button
              size="sm"
              variant={
                pipeline.status === 'blocked' ? 'destructive' : 'outline'
              }
              onClick={() => triggerStatus('blocked')}
              className="justify-start text-xs"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-[#D9534F]" />
              Mark Blocked
            </Button>
            <Button
              size="sm"
              variant={
                pipeline.status === 'maintenance' ? 'secondary' : 'outline'
              }
              onClick={() => triggerStatus('maintenance')}
              className="justify-start text-xs"
            >
              <Wrench className="h-3.5 w-3.5 text-[#718096]" />
              Maintenance
            </Button>
            <Button
              size="sm"
              variant={pipeline.status === 'active' ? 'success' : 'outline'}
              onClick={() => triggerStatus('active')}
              className="justify-start text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Restore Pipe
            </Button>
          </div>
        </div>

        {pipeline.status !== 'active' && (
          <div className="rounded-[10px] border border-[#D99A32]/40 bg-[#FFFBEB] p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#92610E]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Downstream Graph Impact</span>
            </div>
            {!analysis.hasSufficientRoutingData ? (
              <p className="text-xs text-[#92610E]">
                {analysis.routingDataWarning}
              </p>
            ) : impactedNeighbourhoods.length === 0 ? (
              <p className="text-xs text-[#718096]">
                No neighbourhoods rely on {pipeline.id} as a shortest path.
              </p>
            ) : (
              <div className="space-y-1.5">
                {impactedNeighbourhoods.map((nh) => (
                  <div
                    key={nh.node.id}
                    className="rounded-lg border border-[#E4EAF0] bg-white p-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#18283A]">
                        {nh.node.name}
                      </span>
                      <Badge variant={nh.connected ? 'success' : 'danger'}>
                        {nh.connected ? 'Rerouted' : 'Disconnected'}
                      </Badge>
                    </div>
                    {nh.connected && (
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#257855]">
                        <span>
                          Bypass: {nh.activeRoute.pipelineIds.join(' → ')} (
                          {nh.activeRoute.totalDistance} km)
                        </span>
                        <button
                          type="button"
                          onClick={() => setHighlightedRoute(nh.activeRoute)}
                          className="font-semibold underline hover:text-[#18283A]"
                        >
                          Highlight
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={handleSavePipe}
          className="space-y-3 border-t border-[#E4EAF0] pt-4"
        >
          <div className="text-xs font-semibold text-[#18283A]">
            Edit Specifications
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-[#718096]">
                Length (km)
              </label>
              <Input
                type="number"
                step="0.05"
                min="0.05"
                value={pipeLength}
                onChange={(e) => setPipeLength(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#718096]">
                Capacity (MLD)
              </label>
              <Input
                type="number"
                min="1"
                placeholder="Not available"
                value={pipeCapacity}
                onChange={(e) => setPipeCapacity(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#718096]">
              Notes / Maintenance Info
            </label>
            <Input
              value={pipeNotes}
              onChange={(e) => setPipeNotes(e.target.value)}
              placeholder="Valve inspection, source metadata..."
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" size="sm" className="flex-1">
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => setConfirmDeletePipe(true)}
              aria-label="Delete pipeline"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDeletePipe}
        onOpenChange={setConfirmDeletePipe}
        title={`Delete Pipeline ${pipeline.id}?`}
        description={`This will permanently remove pipeline ${pipeline.id} (${pipeline.source} ↔ ${pipeline.target}) and recalculate all network routes.`}
        confirmLabel="Delete Pipeline"
        onConfirm={() => deletePipeline(pipeline.id)}
      />
    </div>
  );
}

function NodeInspector({
  node,
  onClose,
  onSelectPipeline,
}: {
  node: WaterNode;
  onClose: () => void;
  onSelectPipeline: (id: string) => void;
}) {
  const { pipelines, analysis, setHighlightedRoute, updateNode, deleteNode } =
    useNetwork();

  const [nodeName, setNodeName] = useState(node.name);
  const [nodeType, setNodeType] = useState<NodeType>(node.type);
  const [nodeZone, setNodeZone] = useState(node.zone);
  const [nodeStatus, setNodeStatus] = useState<NodeStatus>(node.status);
  const [nodeMetric, setNodeMetric] = useState(
    node.type === 'neighbourhood'
      ? node.population !== null && node.population !== undefined
        ? String(node.population)
        : ''
      : node.capacityMLD !== null && node.capacityMLD !== undefined
        ? String(node.capacityMLD)
        : ''
  );
  const [nodeNotes, setNodeNotes] = useState(node.notes ?? '');
  const [confirmDeleteNode, setConfirmDeleteNode] = useState(false);

  const isReachable = analysis.reachableNodeIds.has(node.id);
  const nhInfo = analysis.neighbourhoods.find((n) => n.node.id === node.id);
  const incidentPipes = pipelines.filter(
    (p) => p.source === node.id || p.target === node.id
  );

  const handleSaveNode = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMetric = nodeMetric.trim()
      ? Math.max(0, Number(nodeMetric) || 0)
      : null;
    updateNode(node.id, {
      name: nodeName.trim() || node.name,
      type: nodeType,
      zone: nodeZone.trim() || node.zone,
      status: nodeStatus,
      ...(nodeType === 'neighbourhood'
        ? { population: parsedMetric }
        : { capacityMLD: parsedMetric }),
      notes: nodeNotes,
    });
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex items-center justify-between border-b border-[#E4EAF0] px-4 py-3.5">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Node Inspector · {node.id}
          </div>
          <div className="mt-0.5 truncate text-base font-bold text-[#18283A]">
            {node.name}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#718096] hover:bg-[#F5F7FA] hover:text-[#18283A]"
          aria-label="Close node inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 p-4">
        <div className="rounded-[10px] border border-[#E4EAF0] bg-[#F5F7FA]/70 p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#718096]">BFS Reachability</span>
            {!analysis.reservoirId ? (
              <Badge variant="warning">No Reservoir Anchor</Badge>
            ) : isReachable ? (
              <Badge variant="success">Connected to Reservoir</Badge>
            ) : (
              <Badge variant="danger">Disconnected</Badge>
            )}
          </div>
          {node.coordinates && (
            <div className="flex items-center justify-between pt-1 border-t border-[#E4EAF0]">
              <span className="text-[#718096]">Geo Coordinates</span>
              <span className="font-mono text-[11px] text-[#18283A]">
                {node.coordinates.lat.toFixed(5)}, {node.coordinates.lng.toFixed(5)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[#718096]">Origin</span>
            <span className="font-medium text-[#18283A] truncate max-w-[180px]">
              {node.dataSource ?? 'Simulated Demo Data'}
            </span>
          </div>
        </div>

        {nhInfo && (
          <div className="rounded-[10px] border border-[#E4EAF0] bg-white p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#18283A]">
                Shortest Active Route
              </span>
              <Badge variant={nhInfo.connected ? 'info' : 'danger'}>
                {nhInfo.connected
                  ? `${nhInfo.activeRoute.totalDistance} km`
                  : 'Unavailable'}
              </Badge>
            </div>
            {nhInfo.connected ? (
              <>
                <div className="text-[11px] text-[#718096] leading-relaxed">
                  {nhInfo.activeRoute.nodeIds.join(' → ')}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => setHighlightedRoute(nhInfo.activeRoute)}
                >
                  <Route className="h-3.5 w-3.5 text-[#32966D]" />
                  Highlight Route on Canvas
                </Button>
              </>
            ) : (
              <p className="text-xs text-[#B83B37]">{nhInfo.disruptionReason}</p>
            )}
          </div>
        )}

        <div>
          <div className="mb-1.5 text-xs font-semibold text-[#18283A]">
            Connected Pipelines ({incidentPipes.length})
          </div>
          <div className="space-y-1.5">
            {incidentPipes.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPipeline(p.id)}
                className="flex w-full items-center justify-between rounded-lg border border-[#E4EAF0] px-2.5 py-1.5 text-left text-xs hover:bg-[#F5F7FA]"
              >
                <span className="font-medium text-[#18283A]">
                  {p.id}: {p.source} ↔ {p.target}
                </span>
                <Badge
                  variant={
                    p.status === 'active'
                      ? 'success'
                      : p.status === 'leaking'
                        ? 'warning'
                        : p.status === 'blocked'
                          ? 'danger'
                          : 'neutral'
                  }
                >
                  {p.status}
                </Badge>
              </button>
            ))}
            {incidentPipes.length === 0 && (
              <div className="text-xs text-[#718096]">
                No pipelines connected yet. Drag handles or click Add Pipeline.
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSaveNode}
          className="space-y-3 border-t border-[#E4EAF0] pt-4"
        >
          <div className="text-xs font-semibold text-[#18283A]">
            Edit Location & Role
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#718096]">
              Location Name
            </label>
            <Input
              value={nodeName}
              onChange={(e) => setNodeName(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-[#718096]">
                Node Type
              </label>
              <Select
                value={nodeType}
                onChange={(e) => setNodeType(e.target.value as NodeType)}
              >
                <option value="reservoir">Central Reservoir</option>
                <option value="treatment">Treatment Plant</option>
                <option value="pumping">Pumping Station</option>
                <option value="tank">Water Tank</option>
                <option value="neighbourhood">Neighbourhood</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#718096]">
                Status
              </label>
              <Select
                value={nodeStatus}
                onChange={(e) => setNodeStatus(e.target.value as NodeStatus)}
              >
                <option value="operational">Operational</option>
                <option value="degraded">Degraded</option>
                <option value="offline">Offline</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-[#718096]">
                Zone / Ward
              </label>
              <Input
                value={nodeZone}
                onChange={(e) => setNodeZone(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#718096]">
                {nodeType === 'neighbourhood'
                  ? 'Population'
                  : 'Capacity (MLD)'}
              </label>
              <Input
                type="number"
                min="0"
                placeholder="Not available"
                value={nodeMetric}
                onChange={(e) => setNodeMetric(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#718096]">
              Notes
            </label>
            <Input
              value={nodeNotes}
              onChange={(e) => setNodeNotes(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" size="sm" className="flex-1">
              <Save className="h-3.5 w-3.5" />
              Save Node
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => setConfirmDeleteNode(true)}
              aria-label="Delete node"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDeleteNode}
        onOpenChange={setConfirmDeleteNode}
        title={`Delete ${node.name}?`}
        description={`This will remove ${node.name} (${node.id}) and ${incidentPipes.length} connected pipeline(s) from the network.`}
        confirmLabel="Delete Location"
        onConfirm={() => deleteNode(node.id)}
      />
    </div>
  );
}

export function SimulatorDetailsPanel() {
  const {
    nodes,
    pipelines,
    analysis,
    selectedNodeId,
    setSelectedNodeId,
    selectedPipelineId,
    setSelectedPipelineId,
    highlightedRoute,
    setHighlightedRoute,
    traversalPreview,
    setTraversalPreview,
  } = useNetwork();

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const selectedPipeline = useMemo(
    () => pipelines.find((p) => p.id === selectedPipelineId) ?? null,
    [pipelines, selectedPipelineId]
  );

  const neighbourhoodNodes = useMemo(
    () => nodes.filter((n) => n.type === 'neighbourhood'),
    [nodes]
  );

  const [rawRouteTargetId, setRawRouteTargetId] = useState<string>('');
  const routeTargetId = useMemo(() => {
    if (neighbourhoodNodes.some((n) => n.id === rawRouteTargetId)) {
      return rawRouteTargetId;
    }
    return neighbourhoodNodes[0]?.id ?? '';
  }, [neighbourhoodNodes, rawRouteTargetId]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  if (selectedPipeline) {
    return (
      <PipelineInspector
        key={selectedPipeline.id}
        pipeline={selectedPipeline}
        nodeMap={nodeMap}
        onClose={() => setSelectedPipelineId(null)}
      />
    );
  }

  if (selectedNode) {
    return (
      <NodeInspector
        key={selectedNode.id}
        node={selectedNode}
        onClose={() => setSelectedNodeId(null)}
        onSelectPipeline={(pid) => {
          setSelectedPipelineId(pid);
          setSelectedNodeId(null);
        }}
      />
    );
  }

  const activeRouteResult =
    analysis.reservoirId && routeTargetId
      ? findShortestPath(nodes, pipelines, analysis.reservoirId, routeTargetId)
      : null;

  const handleRunBFS = () => {
    const res = runBFS(nodes, pipelines);
    setHighlightedRoute(null);
    setTraversalPreview({
      algorithm: 'BFS',
      order: res.traversalOrder,
      treePipelineIds: res.treePipelineIds,
    });
  };

  const handleRunDFS = () => {
    const res = runDFS(nodes, pipelines);
    setHighlightedRoute(null);
    setTraversalPreview({
      algorithm: 'DFS',
      order: res.traversalOrder,
      treePipelineIds: res.treePipelineIds,
    });
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-[#E4EAF0] px-4 py-3.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
          Network Controls
        </div>
        <div className="mt-0.5 text-sm font-bold text-[#18283A]">
          Graph Algorithms & Route Inspector
        </div>
        <p className="mt-1 text-xs text-[#718096]">
          Click any node or pipeline on the canvas to inspect, edit, or simulate a failure.
        </p>
      </div>

      <div className="flex-1 space-y-5 p-4">
        {analysis.routingDataWarning && (
          <div className="rounded-[10px] border border-[#D99A32]/40 bg-[#FFFBEB] p-3 text-xs text-[#92610E] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Incomplete Routing Graph</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              {analysis.routingDataWarning}
            </p>
          </div>
        )}

        <div className="rounded-[12px] border border-[#E4EAF0] bg-[#F5F7FA]/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18283A]">
              <Route className="h-4 w-4 text-[#32966D]" />
              <span>Dijkstra Shortest Path</span>
            </div>
            {highlightedRoute && (
              <button
                type="button"
                onClick={() => setHighlightedRoute(null)}
                className="text-[11px] font-medium text-[#2475B9] hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#718096]">
              Destination Neighbourhood
            </label>
            <Select
              value={routeTargetId}
              onChange={(e) => setRawRouteTargetId(e.target.value)}
              disabled={neighbourhoodNodes.length === 0}
            >
              {neighbourhoodNodes.length === 0 ? (
                <option value="">No neighbourhoods in dataset</option>
              ) : (
                neighbourhoodNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id} — {n.name}
                  </option>
                ))
              )}
            </Select>
          </div>

          {!analysis.hasSufficientRoutingData ? (
            <div className="rounded-lg border border-[#E4EAF0] bg-white p-2.5 text-xs text-[#718096]">
              Requires at least one Reservoir source and one Neighbourhood node to compute delivery routes.
            </div>
          ) : activeRouteResult && activeRouteResult.reachable ? (
            <div className="space-y-2 rounded-lg border border-[#E4EAF0] bg-white p-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#718096]">Total Distance</span>
                <span className="font-bold text-[#257855] tabular-nums">
                  {activeRouteResult.totalDistance} km (
                  {activeRouteResult.segmentCount} hops)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[11px] text-[#18283A]">
                {activeRouteResult.nodeIds.map((nid, idx) => (
                  <React.Fragment key={nid}>
                    <span className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-semibold border border-[#E4EAF0]">
                      {nid}
                    </span>
                    {idx < activeRouteResult.nodeIds.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-[#718096]" />
                    )}
                  </React.Fragment>
                ))}
              </div>
              <Button
                size="sm"
                variant="success"
                className="w-full"
                onClick={() => {
                  setTraversalPreview(null);
                  setHighlightedRoute(activeRouteResult);
                }}
              >
                Highlight Path in Green
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border border-[#D9534F]/30 bg-[#FFF5F5] p-2.5 text-xs text-[#B83B37]">
              No active route available from Central Reservoir to this neighbourhood.
            </div>
          )}
        </div>

        <div className="rounded-[12px] border border-[#E4EAF0] bg-white p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18283A]">
              <GitBranch className="h-4 w-4 text-[#2475B9]" />
              <span>BFS & DFS Connectivity</span>
            </div>
            {traversalPreview && (
              <button
                type="button"
                onClick={() => setTraversalPreview(null)}
                className="text-[11px] font-medium text-[#2475B9] hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRunBFS}
              disabled={!analysis.reservoirId}
            >
              Run BFS
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRunDFS}
              disabled={!analysis.reservoirId}
            >
              Run DFS
            </Button>
          </div>

          {traversalPreview && (
            <div className="rounded-lg border border-[#E4EAF0] bg-[#F5F7FA] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#2475B9]">
                  {traversalPreview.algorithm} Traversal Order
                </span>
                <span className="text-[#718096] tabular-nums">
                  {traversalPreview.order.length}/{nodes.length} reached
                </span>
              </div>
              <div className="text-[11px] font-medium text-[#18283A] leading-relaxed">
                {traversalPreview.order.join(' → ')}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#18283A]">
              Disrupted Pipelines ({analysis.kpis.disruptedPipelines})
            </span>
            <span className="text-[11px] text-[#718096]">Click to inspect</span>
          </div>
          <div className="space-y-1.5">
            {pipelines
              .filter((p) => p.status !== 'active')
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPipelineId(p.id)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-[#E4EAF0] bg-white px-3 py-2 text-left text-xs hover:border-[#2475B9]"
                >
                  <div>
                    <div className="font-semibold text-[#18283A]">{p.id}</div>
                    <div className="text-[11px] text-[#718096]">
                      {p.source} ↔ {p.target}
                    </div>
                  </div>
                  <Badge
                    variant={
                      p.status === 'blocked'
                        ? 'danger'
                        : p.status === 'leaking'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {p.status}
                  </Badge>
                </button>
              ))}
            {analysis.kpis.disruptedPipelines === 0 && (
              <div className="flex items-center gap-2 rounded-[10px] border border-[#32966D]/25 bg-[#ECFDF5]/60 px-3 py-2.5 text-xs text-[#257855]">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                All {pipelines.length} pipelines are active.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
