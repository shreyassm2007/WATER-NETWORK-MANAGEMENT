'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  Layers,
  MapPinOff,
  Network,
  Play,
  Route,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WEEKLY_PERFORMANCE_DATA } from '@/data/seed-network';
import { useNetwork } from '@/context/network-context';
import { DatasetInfoCard } from '@/components/data/dataset-info-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { TimeAgo } from '@/components/ui/time-ago';
import { cn, formatNumber } from '@/lib/utils';

const CHART_TOOLTIP_STYLE = {
  borderRadius: '10px',
  border: '1px solid #E4EAF0',
  boxShadow: '0 4px 12px rgba(20, 43, 69, 0.08)',
  fontSize: '12px',
  backgroundColor: '#FFFFFF',
  color: '#18283A',
};

export default function OverviewPage() {
  const router = useRouter();
  const {
    currentDataset,
    nodes,
    pipelines,
    activities,
    analysis,
    setPipelineStatus,
    setSelectedPipelineId,
    runFailureSimulation,
  } = useNetwork();

  const { kpis } = analysis;
  const isSimulated = currentDataset.metadata.dataType === 'Simulated demo';

  const pipelineStatusData = useMemo(() => {
    const active = pipelines.filter((p) => p.status === 'active').length;
    const leaking = pipelines.filter((p) => p.status === 'leaking').length;
    const blocked = pipelines.filter((p) => p.status === 'blocked').length;
    const maintenance = pipelines.filter((p) => p.status === 'maintenance').length;
    return [
      { name: 'Active', value: active, color: '#32966D' },
      { name: 'Leaking', value: leaking, color: '#D99A32' },
      { name: 'Blocked', value: blocked, color: '#D9534F' },
      { name: 'Maintenance', value: maintenance, color: '#718096' },
    ];
  }, [pipelines]);

  const nodeHealthData = useMemo(() => {
    const types = [
      { key: 'reservoir', label: 'Reservoirs' },
      { key: 'treatment', label: 'Treatment' },
      { key: 'pumping', label: 'Pumping' },
      { key: 'tank', label: 'Tanks' },
      { key: 'neighbourhood', label: 'Areas' },
    ] as const;

    return types.map((t) => {
      const matching = nodes.filter((n) => n.type === t.key);
      const healthy = matching.filter(
        (n) => !analysis.affectedNodeIds.has(n.id) && n.status === 'operational'
      ).length;
      const impacted = matching.length - healthy;
      return {
        category: t.label,
        Operational: healthy,
        Impacted: impacted,
      };
    });
  }, [nodes, analysis.affectedNodeIds]);

  const disruptedPipelines = useMemo(
    () => pipelines.filter((p) => p.status !== 'active'),
    [pipelines]
  );

  const affectedNeighbourhoodList = useMemo(
    () => analysis.neighbourhoods.filter((n) => !n.connected),
    [analysis.neighbourhoods]
  );

  const healthBadge =
    kpis.healthScore >= 90
      ? { label: 'Optimal Connectivity', variant: 'success' as const }
      : kpis.healthScore >= 70
        ? { label: 'Degraded — Rerouting', variant: 'warning' as const }
        : { label: 'Critical Impact', variant: 'danger' as const };

  return (
    <div className="space-y-5">
      {/* Executive Summary Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[12px] border border-[#E4EAF0] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(20,43,69,0.04),0_4px_12px_rgba(20,43,69,0.02)]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isSimulated ? 'warning' : 'success'}>
              {currentDataset.metadata.verificationStatus}
            </Badge>
            <Badge variant={healthBadge.variant}>{healthBadge.label}</Badge>
            <span className="text-[11px] font-medium text-[#718096]">
              SDG 6 · Simplified Connectivity & Route Simulation
            </span>
          </div>
          <h2 className="text-[17px] font-bold tracking-[-0.015em] text-[#18283A]">
            {currentDataset.name}
          </h2>
          <p className="text-xs text-[#718096] tabular-nums">
            {kpis.totalNodes} network nodes · {kpis.totalPipelines} pipelines ·{' '}
            {kpis.connectivityPercentage}% BFS reachability ·{' '}
            {kpis.totalFlowCapacityMLD !== null
              ? `${kpis.totalFlowCapacityMLD} MLD (${isSimulated ? 'simulated' : 'reported'})`
              : 'Capacity not available in source file'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" asChild>
            <Link href="/settings">
              <Upload className="h-3.5 w-3.5 text-[#2475B9]" />
              Import BWSSB / Geo Data
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              runFailureSimulation();
              router.push('/simulator');
            }}
          >
            <Play className="h-3.5 w-3.5 text-[#D99A32]" />
            Run Failure Sim
          </Button>
          <Button asChild>
            <Link href="/simulator">
              <Network className="h-3.5 w-3.5" />
              Open Simulator
            </Link>
          </Button>
        </div>
      </div>

      {/* 6 KPI Cards (Updated per Section 6) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Imported Geo Features
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#2475B9]/10 text-[#2475B9]">
                <Layers className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#18283A] tabular-nums">
              {kpis.geographicalFeatures}
            </div>
            <div className="mt-1 text-[11px] text-[#718096]">
              {kpis.geographicalFeatures > 0
                ? 'From KML / GeoJSON'
                : 'Simulated demo grid'}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Total Network Nodes
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#142B45]/10 text-[#142B45]">
                <Network className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#18283A] tabular-nums">
              {kpis.totalNodes}
            </div>
            <div className="mt-1 text-[11px] text-[#718096] tabular-nums">
              {kpis.totalNeighbourhoods} residential areas
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Active Pipelines
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#32966D]/10 text-[#32966D]">
                <GitBranch className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#32966D] tabular-nums">
              {kpis.activePipelines}
              <span className="text-sm font-normal text-[#718096]">
                /{kpis.totalPipelines}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[#718096]">
              {kpis.connectivityPercentage}% graph reachability
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Failed Pipelines
              </span>
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-[8px]',
                  kpis.failedPipelines > 0
                    ? 'bg-[#D9534F]/10 text-[#D9534F]'
                    : 'bg-[#F5F7FA] text-[#718096]'
                )}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
              </div>
            </div>
            <div
              className={cn(
                'mt-2.5 text-2xl font-bold tracking-tight tabular-nums',
                kpis.failedPipelines > 0 ? 'text-[#D9534F]' : 'text-[#18283A]'
              )}
            >
              {kpis.failedPipelines}
            </div>
            <div className="mt-1 text-[11px] text-[#718096] tabular-nums">
              {kpis.damagedPipelines} fault · {kpis.maintenancePipelines} maint.
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Affected Neighbourhoods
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
              {kpis.affectedNeighbourhoods}
            </div>
            <div className="mt-1 text-[11px] text-[#718096] tabular-nums">
              {kpis.populationAffected > 0
                ? `${formatNumber(kpis.populationAffected)} residents`
                : 'Zero disconnected zones'}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#718096]">
                Alternative Routes
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#32966D]/10 text-[#32966D]">
                <Route className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#18283A] tabular-nums">
              {kpis.alternativeRoutesAvailable}
            </div>
            <div className="mt-1 text-[11px] text-[#718096] tabular-nums">
              {kpis.reroutedNeighbourhoods} actively rerouted
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dataset Information & Verification Section */}
      <DatasetInfoCard />

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Weekly Performance (Demo Series)</CardTitle>
              <Badge variant="neutral">Simulated</Badge>
            </div>
            <CardDescription>
              Demonstration benchmark curve — not live BWSSB sensor pressure or flow
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[268px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_PERFORMANCE_DATA}>
                <defs>
                  <linearGradient id="flowFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B91CE" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#3B91CE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#EDF2F7"
                />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[90, 100]}
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="demandSatisfied"
                  name="Simulated Demand (%)"
                  stroke="#32966D"
                  strokeWidth={2}
                  fillOpacity={0.07}
                  fill="#32966D"
                />
                <Area
                  type="monotone"
                  dataKey="pressureStability"
                  name="Simulated Stability (%)"
                  stroke="#2475B9"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#flowFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Network Connectivity by Tier</CardTitle>
            <CardDescription>
              Operational vs. impacted nodes via live BFS evaluation
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[268px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={nodeHealthData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#EDF2F7"
                />
                <XAxis
                  dataKey="category"
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar
                  dataKey="Operational"
                  stackId="a"
                  fill="#32966D"
                  barSize={28}
                />
                <Bar
                  dataKey="Impacted"
                  stackId="a"
                  fill="#D9534F"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pipeline Status</CardTitle>
              <Badge variant={healthBadge.variant} className="tabular-nums">
                {kpis.healthScore}/100
              </Badge>
            </div>
            <CardDescription>
              Distribution across {kpis.totalPipelines} segments
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between">
            <div className="h-[168px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pipelineStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={3}
                  >
                    {pipelineStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[#E4EAF0]">
              {pipelineStatusData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-1.5 text-[#718096]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold text-[#18283A] tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Critical Alerts Panel + Recent System Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Simulated Disruption Alerts</CardTitle>
              <CardDescription>
                Graph faults and disconnected zones on active topology
              </CardDescription>
            </div>
            <Link
              href="/affected-areas"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2475B9] hover:underline"
            >
              Affected Areas
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {disruptedPipelines.length === 0 &&
            affectedNeighbourhoodList.length === 0 ? (
              <div className="flex items-center gap-3 rounded-[10px] border border-[#32966D]/25 bg-[#ECFDF5]/60 p-4">
                <ShieldCheck className="h-5 w-5 text-[#32966D] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#18283A]">
                    All Configured Corridors Active
                  </div>
                  <div className="text-xs text-[#718096]">
                    No simulated faults or disconnected zones currently active.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {affectedNeighbourhoodList.map((area) => (
                  <div
                    key={area.node.id}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-[#D9534F]/35 bg-[#FFF6F6] px-3.5 py-2.5 transition-colors hover:bg-[#FFF0F0]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-[#D9534F] shrink-0" />
                        <span className="text-xs font-bold text-[#18283A] truncate">
                          {area.node.name} Disconnected
                        </span>
                        <Badge variant="danger">{area.severity}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-[#718096] truncate">
                        {area.disruptionReason}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push('/affected-areas')}
                    >
                      Inspect
                    </Button>
                  </div>
                ))}

                {disruptedPipelines.map((pipe) => (
                  <div
                    key={pipe.id}
                    className="flex items-center justify-between gap-3 rounded-[10px] border border-[#E4EAF0] bg-[#F8FAFC] px-3.5 py-2.5 transition-colors hover:border-[#CBD5E1]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#18283A]">
                          {pipe.id} ({pipe.source} ↔ {pipe.target})
                        </span>
                        <Badge
                          variant={
                            pipe.status === 'blocked'
                              ? 'danger'
                              : pipe.status === 'leaking'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {pipe.status}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-[#718096] truncate">
                        {pipe.maintenanceNotes ||
                          'Excluded from active graph routing.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedPipelineId(pipe.id);
                          router.push('/simulator');
                        }}
                      >
                        Locate
                      </Button>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => setPipelineStatus(pipe.id, 'active')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent System Activities</CardTitle>
              <CardDescription>
                Chronological log of dataset imports, simulations, and status updates
              </CardDescription>
            </div>
            <Link
              href="/pipelines"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2475B9] hover:underline"
            >
              Manage Pipelines
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[#E4EAF0]">
              {activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full shrink-0',
                          act.severity === 'critical'
                            ? 'bg-[#D9534F]'
                            : act.severity === 'warning'
                              ? 'bg-[#D99A32]'
                              : act.severity === 'success'
                                ? 'bg-[#32966D]'
                                : 'bg-[#2475B9]'
                        )}
                      />
                      <span className="text-xs font-semibold text-[#18283A] truncate">
                        {act.title}
                      </span>
                    </div>
                    <p className="mt-0.5 pl-4 text-xs text-[#718096] line-clamp-2">
                      {act.description}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#718096] tabular-nums">
                    <TimeAgo iso={act.timestamp} />
                  </span>
                </div>
              ))}
              {activities.length === 0 && (
                <div className="py-6 text-center text-xs text-[#718096]">
                  No activity logged yet.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
