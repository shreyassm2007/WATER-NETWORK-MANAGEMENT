'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  MapPinOff,
  Network,
  Play,
  Route,
  Search,
  Users,
} from 'lucide-react';
import { useNetwork } from '@/context/network-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn, formatNumber } from '@/lib/utils';

type FilterMode = 'all' | 'disconnected' | 'rerouted' | 'connected';

export default function AffectedAreasPage() {
  const router = useRouter();
  const {
    analysis,
    globalSearch,
    setSelectedNodeId,
    setSelectedPipelineId,
    setHighlightedRoute,
    runFailureSimulation,
  } = useNetwork();

  const [filter, setFilter] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAreas = useMemo(() => {
    const q = (searchQuery || globalSearch).trim().toLowerCase();
    return analysis.neighbourhoods
      .filter((item) => {
        if (filter === 'disconnected') return !item.connected;
        if (filter === 'rerouted') return item.status === 'rerouted';
        if (filter === 'connected') return item.status === 'connected';
        return true;
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.node.name.toLowerCase().includes(q) ||
          item.node.id.toLowerCase().includes(q) ||
          item.node.zone.toLowerCase().includes(q) ||
          (item.disruptionReason ?? '').toLowerCase().includes(q)
        );
      });
  }, [analysis.neighbourhoods, filter, searchQuery, globalSearch]);

  const { kpis } = analysis;

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Disconnected Zones
              </span>
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-[8px]',
                  kpis.affectedNeighbourhoods > 0
                    ? 'bg-[#D9534F]/10 text-[#D9534F]'
                    : 'bg-[#32966D]/10 text-[#32966D]'
                )}
              >
                <MapPinOff className="h-3.5 w-3.5" />
              </div>
            </div>
            <div
              className={cn(
                'mt-2.5 text-2xl font-bold tracking-tight tabular-nums',
                kpis.affectedNeighbourhoods > 0
                  ? 'text-[#D9534F]'
                  : 'text-[#32966D]'
              )}
            >
              {kpis.affectedNeighbourhoods}{' '}
              <span className="text-xs font-normal text-[#718096]">
                / {kpis.totalNeighbourhoods}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Rerouted via Backup
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#D99A32]/12 text-[#D99A32]">
                <Route className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#D99A32] tabular-nums">
              {kpis.reroutedNeighbourhoods}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Population Impacted
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#D9534F]/10 text-[#D9534F]">
                <Users className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#18283A] tabular-nums">
              {formatNumber(kpis.populationAffected)}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Population Served
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#32966D]/10 text-[#32966D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#32966D] tabular-nums">
              {formatNumber(kpis.populationServed)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main List Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle>Affected Area & Reachability Assessment</CardTitle>
            <CardDescription>
              Real-time BFS reachability and disruption attribution across all residential neighbourhoods.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => runFailureSimulation()}
            >
              <Play className="h-3.5 w-3.5 text-[#D99A32]" />
              Run Failure Sim
            </Button>
            <Button size="sm" onClick={() => router.push('/simulator')}>
              <Network className="h-3.5 w-3.5" />
              Open Simulator
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-[10px] border border-[#E4EAF0] bg-[#F5F7FA] p-1">
              {(
                [
                  { key: 'all', label: 'All Neighbourhoods' },
                  { key: 'disconnected', label: 'Disconnected' },
                  { key: 'rerouted', label: 'Rerouted' },
                  { key: 'connected', label: 'Nominal' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    'rounded-[8px] px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer',
                    filter === tab.key
                      ? 'bg-white text-[#18283A] shadow-2xs border border-[#E4EAF0]'
                      : 'text-[#718096] hover:text-[#18283A]'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search neighbourhood or reason..."
                className="pl-8 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4EAF0]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-[0.04em] text-[#64748B] border-b border-[#E4EAF0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Neighbourhood</th>
                  <th className="px-4 py-3 font-semibold">
                    Population / Demand
                  </th>
                  <th className="px-4 py-3 font-semibold">Connection Status</th>
                  <th className="px-4 py-3 font-semibold">
                    Reason for Disruption
                  </th>
                  <th className="px-4 py-3 font-semibold">Impact Severity</th>
                  <th className="px-4 py-3 font-semibold">
                    Alternative Route
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EAF0] bg-white">
                {filteredAreas.map((area) => {
                  const statusBadge =
                    area.status === 'connected' ? (
                      <Badge variant="success">Connected</Badge>
                    ) : area.status === 'rerouted' ? (
                      <Badge variant="warning">Rerouted</Badge>
                    ) : (
                      <Badge variant="danger">Disconnected</Badge>
                    );

                  const severityBadge =
                    area.severity === 'critical' ? (
                      <Badge variant="danger">Critical</Badge>
                    ) : area.severity === 'high' ? (
                      <Badge variant="danger">High</Badge>
                    ) : area.severity === 'medium' ? (
                      <Badge variant="warning">Medium</Badge>
                    ) : area.severity === 'low' ? (
                      <Badge variant="info">Low</Badge>
                    ) : (
                      <Badge variant="neutral">None</Badge>
                    );

                  return (
                    <tr
                      key={area.node.id}
                      className={cn(
                        'transition-colors',
                        !area.connected
                          ? 'bg-[#FFF9F9] hover:bg-[#FFF2F2]'
                          : 'hover:bg-[#F8FAFC]'
                      )}
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#18283A]">
                          {area.node.name}
                        </div>
                        <div className="text-[11px] text-[#718096]">
                          {area.node.id} · {area.node.zone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <div className="font-semibold text-[#18283A]">
                          {formatNumber(area.node.population ?? 0)} residents
                        </div>
                        <div className="text-[11px] text-[#718096]">
                          {area.node.demandMLD ?? 12} MLD demand
                        </div>
                      </td>
                      <td className="px-4 py-3.5">{statusBadge}</td>
                      <td className="px-4 py-3.5 max-w-xs">
                        {area.disruptionReason ? (
                          <div className="flex items-start gap-1.5 text-[#18283A]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D99A32] mt-0.5" />
                            <span>{area.disruptionReason}</span>
                          </div>
                        ) : (
                          <span className="text-[#718096]">
                            Primary path nominal (
                            {area.activeRoute.pipelineIds.join(' → ')})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">{severityBadge}</td>
                      <td className="px-4 py-3.5 tabular-nums">
                        {area.status === 'disconnected' ? (
                          <span className="font-semibold text-[#B43834]">
                            No Route Available
                          </span>
                        ) : area.alternativeAvailable ? (
                          <span className="font-medium text-[#237050]">
                            Available ({area.activeRoute.totalDistance} km)
                          </span>
                        ) : (
                          <span className="text-[#718096]">
                            Single Feeder Only
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedNodeId(area.node.id);
                            setSelectedPipelineId(null);
                            if (area.connected && area.activeRoute.reachable) {
                              setHighlightedRoute(area.activeRoute);
                            } else {
                              setHighlightedRoute(null);
                            }
                            router.push('/simulator');
                          }}
                        >
                          Inspect in Map
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filteredAreas.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-xs text-[#718096]"
                    >
                      No neighbourhoods match the selected filter criteria.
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
