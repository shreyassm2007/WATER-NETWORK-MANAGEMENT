'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Network,
  Route as RouteIcon,
} from 'lucide-react';
import { useNetwork } from '@/context/network-context';
import { findShortestPath } from '@/lib/graph';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function AlternativeRoutesPage() {
  const router = useRouter();
  const {
    nodes,
    pipelines,
    analysis,
    setHighlightedRoute,
    setSelectedNodeId,
    setSelectedPipelineId,
  } = useNetwork();

  const neighbourhoodNodes = useMemo(
    () => nodes.filter((n) => n.type === 'neighbourhood'),
    [nodes]
  );

  const [rawTargetId, setSelectedTargetId] = useState<string>('');

  const selectedTargetId = useMemo(() => {
    if (neighbourhoodNodes.some((n) => n.id === rawTargetId)) {
      return rawTargetId;
    }
    return neighbourhoodNodes[0]?.id ?? '';
  }, [neighbourhoodNodes, rawTargetId]);

  const selectedAnalysis = useMemo(
    () =>
      analysis.neighbourhoods.find((nh) => nh.node.id === selectedTargetId) ??
      null,
    [analysis.neighbourhoods, selectedTargetId]
  );

  const contingencyRoute = useMemo(() => {
    if (!analysis.reservoirId || !selectedTargetId || !selectedAnalysis) {
      return null;
    }
    const baseEdges = selectedAnalysis.normalRoute.pipelineIds;
    if (baseEdges.length === 0) return null;

    let bestBypass = null;
    for (const pid of baseEdges) {
      const candidate = findShortestPath(
        nodes,
        pipelines,
        analysis.reservoirId,
        selectedTargetId,
        { excludePipelineIds: new Set([pid]) }
      );
      if (
        candidate.reachable &&
        (!bestBypass || candidate.totalDistance < bestBypass.totalDistance)
      ) {
        bestBypass = candidate;
      }
    }
    return bestBypass;
  }, [analysis.reservoirId, selectedTargetId, selectedAnalysis, nodes, pipelines]);

  const handleHighlightInSimulator = (
    route: NonNullable<typeof selectedAnalysis>['activeRoute']
  ) => {
    if (!route.reachable) return;
    setHighlightedRoute(route);
    setSelectedNodeId(null);
    setSelectedPipelineId(null);
    router.push('/simulator');
  };

  return (
    <div className="space-y-6">
      {analysis.routingDataWarning && (
        <div className="flex items-start justify-between gap-4 rounded-[12px] border border-[#D99A32]/45 bg-[#FFFBEB] p-4 text-xs text-[#92610E]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#D99A32]" />
            <div>
              <div className="font-bold text-[#18283A]">
                Insufficient Graph Metadata for Automated Routing
              </div>
              <p className="mt-0.5">{analysis.routingDataWarning}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => router.push('/simulator')}
          >
            Edit in Simulator
          </Button>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle>Dijkstra Route & Redundancy Analyzer</CardTitle>
            <CardDescription>
              Compute shortest active delivery paths from the Central Reservoir by pipeline length (km), compare against baseline routes, and verify backup availability.
            </CardDescription>
          </div>
          <div className="w-full md:w-72">
            <Select
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              aria-label="Select destination neighbourhood"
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
        </CardHeader>

        {selectedAnalysis && (
          <CardContent className="space-y-5">
            <div
              className={cn(
                'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[12px] border p-4',
                selectedAnalysis.status === 'connected'
                  ? 'border-[#32966D]/30 bg-[#ECFDF5]/60'
                  : selectedAnalysis.status === 'rerouted'
                    ? 'border-[#D99A32]/40 bg-[#FFFBEB]'
                    : 'border-[#D9534F]/40 bg-[#FFF5F5]'
              )}
            >
              <div className="flex items-start gap-3">
                {selectedAnalysis.connected ? (
                  <CheckCircle2
                    className={cn(
                      'h-5 w-5 shrink-0 mt-0.5',
                      selectedAnalysis.status === 'rerouted'
                        ? 'text-[#D99A32]'
                        : 'text-[#32966D]'
                    )}
                  />
                ) : (
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-[#D9534F]" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#18283A]">
                      {selectedAnalysis.node.name}
                    </span>
                    <Badge
                      variant={
                        selectedAnalysis.status === 'connected'
                          ? 'success'
                          : selectedAnalysis.status === 'rerouted'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {selectedAnalysis.status === 'connected'
                        ? 'Primary Route Active'
                        : selectedAnalysis.status === 'rerouted'
                          ? 'Alternative Route Active'
                          : 'No Route Available'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#718096]">
                    {selectedAnalysis.disruptionReason ??
                      'Shortest baseline corridor is healthy and operating without detours.'}
                  </p>
                </div>
              </div>

              {selectedAnalysis.activeRoute.reachable && (
                <Button
                  variant="success"
                  onClick={() =>
                    handleHighlightInSimulator(selectedAnalysis.activeRoute)
                  }
                >
                  <Network className="h-4 w-4" />
                  Highlight Green Route in Simulator
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-[#E4EAF0] bg-[#F5F7FA]/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RouteIcon className="h-4 w-4 text-[#2475B9]" />
                    <span className="text-sm font-semibold text-[#18283A]">
                      Normal (Baseline) Route
                    </span>
                  </div>
                  <Badge variant="info">
                    {selectedAnalysis.normalRoute.reachable
                      ? `${selectedAnalysis.normalRoute.totalDistance} km`
                      : 'N/A'}
                  </Badge>
                </div>

                {selectedAnalysis.normalRoute.reachable ? (
                  <>
                    <div className="grid grid-cols-3 gap-2 rounded-[10px] border border-[#E4EAF0] bg-white p-3 text-center">
                      <div>
                        <div className="text-[11px] text-[#718096]">
                          Distance
                        </div>
                        <div className="text-sm font-bold text-[#18283A] tabular-nums">
                          {selectedAnalysis.normalRoute.totalDistance} km
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#718096]">
                          Segments
                        </div>
                        <div className="text-sm font-bold text-[#18283A] tabular-nums">
                          {selectedAnalysis.normalRoute.segmentCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#718096]">
                          Min Capacity
                        </div>
                        <div className="text-sm font-bold text-[#18283A] tabular-nums">
                          {selectedAnalysis.normalRoute.bottleneckCapacity !==
                          null
                            ? `${selectedAnalysis.normalRoute.bottleneckCapacity} MLD`
                            : 'Not available'}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {selectedAnalysis.normalRoute.steps.map((step) => {
                        const isBlocked =
                          selectedAnalysis.blockingPipelines.includes(
                            step.pipelineId
                          );
                        return (
                          <div
                            key={step.pipelineId}
                            className={cn(
                              'flex items-center justify-between rounded-lg border px-3 py-2 text-xs',
                              isBlocked
                                ? 'border-[#D9534F]/40 bg-[#FFF5F5]'
                                : 'border-[#E4EAF0] bg-white'
                            )}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold text-[#18283A]">
                                {step.fromId}
                              </span>
                              <ArrowRight className="h-3 w-3 text-[#718096] shrink-0" />
                              <span className="font-semibold text-[#18283A]">
                                {step.toId}
                              </span>
                              <span className="text-[#718096] truncate">
                                ({step.toName})
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-medium text-[#718096] tabular-nums">
                                {step.pipelineId} · {step.length} km
                              </span>
                              {isBlocked && (
                                <Badge variant="danger">Disrupted</Badge>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="rounded-lg border border-[#E4EAF0] bg-white p-4 text-xs text-[#718096]">
                    No topological path exists from Reservoir in current configuration.
                  </div>
                )}
              </div>

              <div className="rounded-[12px] border border-[#E4EAF0] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-[#32966D]" />
                    <span className="text-sm font-semibold text-[#18283A]">
                      {selectedAnalysis.status === 'rerouted'
                        ? 'Active Alternative Route'
                        : selectedAnalysis.connected
                          ? 'Best Contingency Alternative'
                          : 'Alternative Route Availability'}
                    </span>
                  </div>
                  {selectedAnalysis.status === 'rerouted' ? (
                    <Badge variant="success">
                      {selectedAnalysis.activeRoute.totalDistance} km
                    </Badge>
                  ) : selectedAnalysis.connected && contingencyRoute ? (
                    <Badge variant="success">
                      Backup: {contingencyRoute.totalDistance} km
                    </Badge>
                  ) : (
                    <Badge variant="danger">Unavailable</Badge>
                  )}
                </div>

                {(() => {
                  const displayRoute =
                    selectedAnalysis.status === 'rerouted'
                      ? selectedAnalysis.activeRoute
                      : selectedAnalysis.connected
                        ? contingencyRoute
                        : null;

                  if (!displayRoute || !displayRoute.reachable) {
                    return (
                      <div className="rounded-[10px] border border-[#D9534F]/30 bg-[#FFF5F5] p-5 text-center space-y-2">
                        <AlertCircle className="mx-auto h-6 w-6 text-[#D9534F]" />
                        <div className="text-sm font-semibold text-[#B83B37]">
                          No Alternative Route Exists
                        </div>
                        <p className="text-xs text-[#718096]">
                          {selectedAnalysis.node.name} has no redundant pipeline path around the current disruption or primary link.
                        </p>
                      </div>
                    );
                  }

                  const distanceDelta = Number(
                    (
                      displayRoute.totalDistance -
                      selectedAnalysis.normalRoute.totalDistance
                    ).toFixed(2)
                  );

                  return (
                    <>
                      <div className="grid grid-cols-3 gap-2 rounded-[10px] border border-[#32966D]/25 bg-[#ECFDF5]/50 p-3 text-center">
                        <div>
                          <div className="text-[11px] text-[#718096]">
                            Total Distance
                          </div>
                          <div className="text-sm font-bold text-[#257855] tabular-nums">
                            {displayRoute.totalDistance} km
                            {distanceDelta > 0 && (
                              <span className="ml-1 text-[10px] text-[#A77116]">
                                (+{distanceDelta})
                              </span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#718096]">
                            Segments
                          </div>
                          <div className="text-sm font-bold text-[#18283A] tabular-nums">
                            {displayRoute.segmentCount}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#718096]">
                            Bottleneck
                          </div>
                          <div className="text-sm font-bold text-[#18283A] tabular-nums">
                            {displayRoute.bottleneckCapacity !== null
                              ? `${displayRoute.bottleneckCapacity} MLD`
                              : 'Not available'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {displayRoute.steps.map((step) => (
                          <div
                            key={step.pipelineId}
                            className="flex items-center justify-between rounded-lg border border-[#32966D]/25 bg-[#ECFDF5]/35 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold text-[#18283A]">
                                {step.fromId}
                              </span>
                              <ArrowRight className="h-3 w-3 text-[#32966D] shrink-0" />
                              <span className="font-semibold text-[#18283A]">
                                {step.toId}
                              </span>
                              <span className="text-[#718096] truncate">
                                ({step.toName})
                              </span>
                            </div>
                            <span className="font-medium text-[#257855] shrink-0 tabular-nums">
                              {step.pipelineId} · {step.length} km
                            </span>
                          </div>
                        ))}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full border-[#32966D]/40 text-[#257855] hover:bg-[#ECFDF5]"
                        onClick={() => handleHighlightInSimulator(displayRoute)}
                      >
                        Preview This Route in Simulator
                      </Button>
                    </>
                  );
                })()}
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Network-Wide Route Matrix</CardTitle>
          <CardDescription>
            Live shortest path summary for every residential neighbourhood
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-[10px] border border-[#E4EAF0]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-[0.04em] text-[#64748B] border-b border-[#E4EAF0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 font-semibold">Route Status</th>
                  <th className="px-4 py-3 font-semibold">Active Path</th>
                  <th className="px-4 py-3 font-semibold">Distance</th>
                  <th className="px-4 py-3 font-semibold">Segments</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EAF0] bg-white">
                {analysis.neighbourhoods.map((nh) => (
                  <tr
                    key={nh.node.id}
                    className={cn(
                      'transition-colors hover:bg-[#F8FAFC]',
                      nh.node.id === selectedTargetId && 'bg-[#EBF5FF]/45'
                    )}
                  >
                    <td className="px-4 py-3.5 font-semibold text-[#18283A]">
                      {nh.node.name} ({nh.node.id})
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          nh.status === 'connected'
                            ? 'success'
                            : nh.status === 'rerouted'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {nh.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-[#718096]">
                      {nh.activeRoute.reachable
                        ? nh.activeRoute.nodeIds.join(' → ')
                        : 'Disconnected'}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#18283A] tabular-nums">
                      {nh.activeRoute.reachable
                        ? `${nh.activeRoute.totalDistance} km`
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-[#18283A] tabular-nums">
                      {nh.activeRoute.reachable
                        ? nh.activeRoute.segmentCount
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedTargetId(nh.node.id)}
                      >
                        Analyze
                      </Button>
                    </td>
                  </tr>
                ))}
                {analysis.neighbourhoods.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-xs text-[#718096]"
                    >
                      No neighbourhood nodes defined in the active dataset.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
