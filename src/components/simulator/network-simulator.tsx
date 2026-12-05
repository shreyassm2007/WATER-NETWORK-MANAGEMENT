'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type EdgeMouseHandler,
  type NodeMouseHandler,
  type OnNodesChange,
} from '@xyflow/react';
import {
  AlertTriangle,
  Cylinder,
  Droplets,
  Factory,
  Gauge,
  GitBranch,
  Home,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { DEMO_SCENARIOS } from '@/data/seed-network';
import { useNetwork } from '@/context/network-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Select } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AddPipelineDialog } from '@/components/simulator/add-pipeline-dialog';
import { SimulatorDetailsPanel } from '@/components/simulator/details-panel';
import {
  PipelineEdgeComponent,
  type PipelineFlowEdge,
} from '@/components/simulator/pipeline-edge';
import {
  WaterNodeComponent,
  type WaterFlowNode,
} from '@/components/simulator/water-node';
import { cn } from '@/lib/utils';

const nodeTypes = {
  waterNode: WaterNodeComponent,
};

const edgeTypes = {
  pipelineEdge: PipelineEdgeComponent,
};

function SimulatorCanvasInner() {
  const {
    currentDataset,
    nodes,
    pipelines,
    analysis,
    settings,
    globalSearch,
    selectedNodeId,
    setSelectedNodeId,
    selectedPipelineId,
    setSelectedPipelineId,
    highlightedRoute,
    traversalPreview,
    addNode,
    updateNodePosition,
    applyScenario,
    runFailureSimulation,
    resetNetwork,
  } = useNetwork();

  const { fitView } = useReactFlow();

  const [localSearch, setLocalSearch] = useState('');
  const [addPipeOpen, setAddPipeOpen] = useState(false);
  const [connectDefaults, setConnectDefaults] = useState<{
    source?: string;
    target?: string;
  }>({});
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState('nominal');
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const [draggingPositions, setDraggingPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  const effectiveSearch = (localSearch || globalSearch).trim().toLowerCase();

  const highlightedNodeSet = useMemo(
    () => new Set(highlightedRoute?.nodeIds ?? []),
    [highlightedRoute]
  );
  const highlightedPipeSet = useMemo(
    () => new Set(highlightedRoute?.pipelineIds ?? []),
    [highlightedRoute]
  );
  const traversalNodeOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    traversalPreview?.order.forEach((id, idx) => map.set(id, idx + 1));
    return map;
  }, [traversalPreview]);
  const traversalPipeSet = useMemo(
    () => new Set(traversalPreview?.treePipelineIds ?? []),
    [traversalPreview]
  );

  const flowNodes: WaterFlowNode[] = useMemo(() => {
    return nodes.map((n) => {
      const pos = draggingPositions[n.id] ?? n.position;
      const isSearchMatch =
        effectiveSearch.length > 0 &&
        (n.name.toLowerCase().includes(effectiveSearch) ||
          n.id.toLowerCase().includes(effectiveSearch) ||
          n.zone.toLowerCase().includes(effectiveSearch));

      return {
        id: n.id,
        type: 'waterNode',
        position: pos,
        selected: selectedNodeId === n.id,
        data: {
          id: n.id,
          name: n.name,
          nodeType: n.type,
          status: n.status,
          zone: n.zone,
          capacityMLD: n.capacityMLD,
          population: n.population,
          isAffected: analysis.affectedNodeIds.has(n.id),
          isOnHighlightedRoute: highlightedNodeSet.has(n.id),
          isTraversalHighlighted: traversalNodeOrderMap.has(n.id),
          isSearchMatch,
          traversalStep: traversalNodeOrderMap.get(n.id),
        },
      };
    });
  }, [
    nodes,
    draggingPositions,
    effectiveSearch,
    selectedNodeId,
    analysis.affectedNodeIds,
    highlightedNodeSet,
    traversalNodeOrderMap,
  ]);

  const flowEdges: PipelineFlowEdge[] = useMemo(() => {
    return pipelines.map((p) => ({
      id: p.id,
      source: p.source,
      target: p.target,
      type: 'pipelineEdge',
      selected: selectedPipelineId === p.id,
      data: {
        pipelineId: p.id,
        length: p.length,
        capacity: p.capacity ?? 0,
        status: p.status,
        isOnHighlightedRoute: highlightedPipeSet.has(p.id),
        isOnTraversalTree: traversalPipeSet.has(p.id),
        animateFlow: settings.animateWaterFlow,
        showLabel: settings.showPipelineLabels,
      },
    }));
  }, [
    pipelines,
    selectedPipelineId,
    highlightedPipeSet,
    traversalPipeSet,
    settings.animateWaterFlow,
    settings.showPipelineLabels,
  ]);

  const onNodesChange: OnNodesChange<WaterFlowNode> = useCallback(
    (changes) => {
      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          if (change.dragging) {
            setDraggingPositions((prev) => ({
              ...prev,
              [change.id]: change.position!,
            }));
          } else {
            setDraggingPositions((prev) => {
              const next = { ...prev };
              delete next[change.id];
              return next;
            });
            updateNodePosition(change.id, change.position);
          }
        }
      }
    },
    [updateNodePosition]
  );

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    setConnectDefaults({
      source: connection.source,
      target: connection.target,
    });
    setAddPipeOpen(true);
  }, []);

  const onNodeClick: NodeMouseHandler<WaterFlowNode> = useCallback(
    (_, node) => {
      setSelectedNodeId(node.id);
      setSelectedPipelineId(null);
      setInspectorOpen(true);
    },
    [setSelectedNodeId, setSelectedPipelineId]
  );

  const onEdgeClick: EdgeMouseHandler<PipelineFlowEdge> = useCallback(
    (_, edge) => {
      setSelectedPipelineId(edge.id);
      setSelectedNodeId(null);
      setInspectorOpen(true);
    },
    [setSelectedPipelineId, setSelectedNodeId]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
    setSelectedPipelineId(null);
  }, [setSelectedNodeId, setSelectedPipelineId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.12, duration: 250 });
    }, 60);
    return () => clearTimeout(timer);
  }, [nodes.length, inspectorOpen, currentDataset.id, fitView]);

  const handleScenarioChange = (scenarioId: string) => {
    setSelectedScenario(scenarioId);
    applyScenario(scenarioId);
  };

  const { kpis } = analysis;
  const isSimulated = currentDataset.metadata.dataType === 'Simulated demo';

  return (
    <div className="flex flex-col gap-3">
      {/* Compact Live Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E4EAF0] bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(20,43,69,0.03)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-medium text-[#718096]">
              Nodes
            </span>
            <span className="text-sm font-bold text-[#18283A] tabular-nums">
              {kpis.totalNodes}
            </span>
          </div>
          <div className="hidden sm:block h-4 w-px bg-[#E4EAF0]" />
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-medium text-[#718096]">
              Active Pipes
            </span>
            <span className="text-sm font-bold text-[#32966D] tabular-nums">
              {kpis.activePipelines}
              <span className="text-xs font-normal text-[#718096]">
                /{kpis.totalPipelines}
              </span>
            </span>
          </div>
          <div className="hidden sm:block h-4 w-px bg-[#E4EAF0]" />
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-medium text-[#718096]">
              Failed / Out
            </span>
            <span
              className={cn(
                'text-sm font-bold tabular-nums',
                kpis.failedPipelines > 0 ? 'text-[#D9534F]' : 'text-[#18283A]'
              )}
            >
              {kpis.failedPipelines}
            </span>
          </div>
          <div className="hidden sm:block h-4 w-px bg-[#E4EAF0]" />
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-medium text-[#718096]">
              Affected Areas
            </span>
            <span
              className={cn(
                'text-sm font-bold tabular-nums',
                kpis.affectedNeighbourhoods > 0
                  ? 'text-[#D9534F]'
                  : 'text-[#32966D]'
              )}
            >
              {kpis.affectedNeighbourhoods}
            </span>
          </div>
          <div className="hidden sm:block h-4 w-px bg-[#E4EAF0]" />
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-medium text-[#718096]">
              Connectivity
            </span>
            <span className="text-sm font-bold text-[#2475B9] tabular-nums">
              {kpis.connectivityPercentage}%
            </span>
          </div>
          <div className="hidden md:block h-4 w-px bg-[#E4EAF0]" />
          <div className="hidden md:flex items-baseline gap-2">
            <span className="text-[11px] font-medium text-[#718096]">
              Alt. Routes
            </span>
            <span className="text-sm font-bold text-[#32966D] tabular-nums">
              {kpis.alternativeRoutesAvailable}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={isSimulated ? 'warning' : 'success'}>
            {currentDataset.metadata.verificationStatus}
          </Badge>
          <Badge
            variant={
              kpis.healthScore >= 90
                ? 'success'
                : kpis.healthScore >= 70
                  ? 'warning'
                  : 'danger'
            }
          >
            Score {kpis.healthScore}%
          </Badge>
        </div>
      </div>

      {/* Organized 3-Zone Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-[#E4EAF0] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(20,43,69,0.03)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="hidden xl:inline-block px-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#718096]">
            Add
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addNode('reservoir')}
              >
                <Droplets className="h-3.5 w-3.5 text-[#2475B9]" />
                Reservoir
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add Central Reservoir source node</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addNode('treatment')}
              >
                <Factory className="h-3.5 w-3.5 text-[#3B91CE]" />
                Treatment
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add Water Treatment Plant</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addNode('pumping')}
              >
                <Gauge className="h-3.5 w-3.5 text-[#5B4B8A]" />
                Pump Station
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add Pumping / Booster Station</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="sm" variant="outline" onClick={() => addNode('tank')}>
                <Cylinder className="h-3.5 w-3.5 text-[#142B45]" />
                Tank
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add Water Storage Tank</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => addNode('neighbourhood')}
              >
                <Home className="h-3.5 w-3.5 text-[#32966D]" />
                Neighbourhood
              </Button>
            </TooltipTrigger>
            <TooltipContent>Add Residential Neighbourhood</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="default"
                onClick={() => {
                  setConnectDefaults({});
                  setAddPipeOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Pipeline
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              Connect two nodes (or drag node handles on canvas)
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-36 sm:w-44">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Locate node..."
              className="h-8 w-full rounded-[8px] border border-[#E4EAF0] bg-[#F5F7FA] pl-8 pr-2 text-xs text-[#18283A] placeholder:text-[#718096] transition-colors focus:border-[#2475B9] focus:bg-white focus:outline-none"
            />
          </div>

          {!currentDataset.metadata.isImported && (
            <div className="w-44 sm:w-48">
              <Select
                value={selectedScenario}
                onChange={(e) => handleScenarioChange(e.target.value)}
                className="h-8 text-xs font-medium bg-[#F5F7FA]"
                aria-label="Select demonstration scenario"
              >
                {DEMO_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <Button
            size="sm"
            variant="warning"
            onClick={() => {
              runFailureSimulation();
              setInspectorOpen(true);
            }}
          >
            <Play className="h-3.5 w-3.5" />
            Run Failure Sim
          </Button>

          <div className="hidden sm:block h-5 w-px bg-[#E4EAF0]" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fitView({ padding: 0.12, duration: 280 })}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Fit</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Fit entire network to canvas</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmResetOpen(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Reset</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reset to demo dataset baseline</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setInspectorOpen((v) => !v)}
              >
                {inspectorOpen ? (
                  <PanelRightClose className="h-3.5 w-3.5" />
                ) : (
                  <PanelRightOpen className="h-3.5 w-3.5" />
                )}
                <span className="hidden lg:inline">
                  {inspectorOpen ? 'Hide Panel' : 'Inspector'}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {inspectorOpen
                ? 'Expand canvas by hiding inspector'
                : 'Open inspector & graph algorithms'}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Main Canvas + Inspector Grid */}
      <div
        className={cn(
          'grid grid-cols-1 gap-3',
          inspectorOpen ? 'xl:grid-cols-[1fr_360px]' : 'xl:grid-cols-1'
        )}
      >
        <div className="relative h-[580px] xl:h-[calc(100vh-13.25rem)] min-h-[580px] rounded-[12px] border border-[#E4EAF0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(20,43,69,0.05),0_6px_18px_rgba(20,43,69,0.03)]">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onEdgeClick={onEdgeClick}
            onPaneClick={onPaneClick}
            fitView
            minZoom={0.3}
            maxZoom={1.85}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.2}
              color="#DCE4EE"
            />
            <Controls position="bottom-left" />
            <MiniMap
              position="bottom-right"
              nodeColor={(n) => {
                const data = n.data as WaterFlowNode['data'] | undefined;
                if (data?.isAffected) return '#D9534F';
                if (data?.isOnHighlightedRoute) return '#32966D';
                if (data?.nodeType === 'pumping') return '#5B4B8A';
                if (data?.nodeType === 'tank') return '#142B45';
                return '#2475B9';
              }}
              maskColor="rgba(245, 247, 250, 0.78)"
              className="hidden sm:block"
            />
          </ReactFlow>

          {/* Canvas Legend (all node types + pipeline states) */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2.5 rounded-[10px] border border-[#E4EAF0] bg-white/95 px-3 py-1.5 text-[10.5px] shadow-xs backdrop-blur-[2px]">
            <span className="flex items-center gap-1 font-medium text-[#2475B9]">
              <span className="h-2 w-2 rounded-full bg-[#2475B9]" />
              Reservoir
            </span>
            <span className="flex items-center gap-1 font-medium text-[#2475B9]">
              <span className="h-2 w-2 rounded-full bg-[#3B91CE]" />
              Treatment
            </span>
            <span className="flex items-center gap-1 font-medium text-[#5B4B8A]">
              <span className="h-2 w-2 rounded-full bg-[#5B4B8A]" />
              Pump
            </span>
            <span className="flex items-center gap-1 font-medium text-[#142B45]">
              <span className="h-2 w-2 rounded-full bg-[#142B45]" />
              Tank
            </span>
            <span className="flex items-center gap-1 font-medium text-[#237050]">
              <span className="h-2 w-2 rounded-full bg-[#32966D]" />
              Area
            </span>
            <span className="h-3 w-px bg-[#E4EAF0]" />
            <span className="flex items-center gap-1 font-medium text-[#4A5568]">
              <span className="h-0.5 w-3.5 bg-[#3B91CE]" />
              Active
            </span>
            <span className="flex items-center gap-1 font-medium text-[#237050]">
              <span className="h-0.5 w-3.5 bg-[#32966D]" />
              Alt. Route
            </span>
            <span className="flex items-center gap-1 font-medium text-[#B43834]">
              <span className="h-0.5 w-3.5 border-t-2 border-dashed border-[#D9534F]" />
              Failed
            </span>
          </div>

          {/* Routing Warning for Incomplete Imported Datasets */}
          {analysis.routingDataWarning && (
            <div className="absolute left-3 bottom-14 z-10 max-w-md rounded-[10px] border border-[#D99A32]/45 bg-[#FFFBEB]/95 px-3 py-2 text-xs text-[#92610E] shadow-xs">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Incomplete Routing Graph</span>
              </div>
              <p className="mt-0.5 text-[11px]">{analysis.routingDataWarning}</p>
            </div>
          )}

          {/* Active Route Overlay Pill */}
          {highlightedRoute && highlightedRoute.reachable && (
            <div className="absolute right-3 top-3 z-10 max-w-xs rounded-[10px] border border-[#32966D]/40 bg-[#ECFDF5]/95 px-3 py-2 text-xs shadow-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#237050] tabular-nums">
                <GitBranch className="h-3.5 w-3.5" />
                <span>
                  Shortest Route Active · {highlightedRoute.totalDistance} km
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#18283A]">
                {highlightedRoute.nodeIds.join(' → ')}
              </div>
            </div>
          )}

          {/* Disconnected Warning Pill */}
          {kpis.affectedNeighbourhoods > 0 && analysis.reservoirId && (
            <div className="absolute left-1/2 bottom-4 z-10 -translate-x-1/2 hidden md:flex items-center gap-2 rounded-full border border-[#D9534F]/40 bg-[#FFF5F5]/95 px-3.5 py-1.5 text-xs font-semibold text-[#B43834] shadow-sm">
              <Badge variant="danger">
                {kpis.affectedNeighbourhoods} Disconnected
              </Badge>
              <span>
                {analysis.neighbourhoods
                  .filter((n) => !n.connected)
                  .map((n) => n.node.name)
                  .join(', ')}
              </span>
            </div>
          )}
        </div>

        {inspectorOpen && (
          <div className="h-[580px] xl:h-[calc(100vh-13.25rem)] min-h-[580px] rounded-[12px] border border-[#E4EAF0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(20,43,69,0.05),0_6px_18px_rgba(20,43,69,0.03)]">
            <SimulatorDetailsPanel />
          </div>
        )}
      </div>

      <AddPipelineDialog
        open={addPipeOpen}
        onOpenChange={setAddPipeOpen}
        defaultSource={connectDefaults.source}
        defaultTarget={connectDefaults.target}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset to Demo Dataset?"
        description="This will restore the seeded demonstration topology and clear any simulated disruptions on the current demo grid."
        confirmLabel="Reset to Demo"
        variant="warning"
        onConfirm={() => {
          setSelectedScenario('nominal');
          resetNetwork();
        }}
      />
    </div>
  );
}

export function NetworkSimulator() {
  return (
    <ReactFlowProvider>
      <SimulatorCanvasInner />
    </ReactFlowProvider>
  );
}
