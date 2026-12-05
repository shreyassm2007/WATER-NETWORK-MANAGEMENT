'use client';

import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CONNECTIVITY_HISTORY_DATA,
  DISRUPTION_HISTORY_DATA,
  WEEKLY_PERFORMANCE_DATA,
} from '@/data/seed-network';
import { useNetwork } from '@/context/network-context';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const CHART_TOOLTIP_STYLE = {
  borderRadius: '10px',
  border: '1px solid #E4EAF0',
  boxShadow: '0 4px 12px rgba(20, 43, 69, 0.08)',
  fontSize: '12px',
  backgroundColor: '#FFFFFF',
  color: '#18283A',
};

export default function AnalyticsPage() {
  const { currentDataset, pipelines, analysis } = useNetwork();
  const { kpis } = analysis;
  const isSimulated = currentDataset.metadata.dataType === 'Simulated demo';

  const pipelineStatusDistribution = useMemo(
    () => [
      {
        name: 'Active',
        count: pipelines.filter((p) => p.status === 'active').length,
        color: '#32966D',
      },
      {
        name: 'Leaking',
        count: pipelines.filter((p) => p.status === 'leaking').length,
        color: '#D99A32',
      },
      {
        name: 'Blocked',
        count: pipelines.filter((p) => p.status === 'blocked').length,
        color: '#D9534F',
      },
      {
        name: 'Maintenance',
        count: pipelines.filter((p) => p.status === 'maintenance').length,
        color: '#718096',
      },
    ],
    [pipelines]
  );

  const connectivitySeries = useMemo(() => {
    const base = [...CONNECTIVITY_HISTORY_DATA];
    base[base.length - 1] = {
      time: 'Now',
      connectivity: kpis.connectivityPercentage,
      activeFlow: kpis.totalFlowCapacityMLD ?? 0,
      disruptions: kpis.disruptedPipelines,
    };
    return base;
  }, [kpis]);

  const neighbourhoodStats = useMemo(
    () =>
      analysis.neighbourhoods.map((nh) => ({
        name: nh.node.name.replace(' (Demo)', '').replace(' Ward', ''),
        demandMLD: nh.node.demandMLD ?? 0,
        routeDistance: nh.activeRoute.reachable
          ? nh.activeRoute.totalDistance
          : 0,
      })),
    [analysis.neighbourhoods]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="text-[11.5px] font-medium text-[#718096]">
              Graph Health Index
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold tracking-tight text-[#18283A] tabular-nums">
                {kpis.healthScore}%
              </span>
              <Badge
                variant={
                  kpis.healthScore >= 90
                    ? 'success'
                    : kpis.healthScore >= 70
                      ? 'warning'
                      : 'danger'
                }
              >
                {isSimulated ? 'Simulated' : 'Computed'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="text-[11.5px] font-medium text-[#718096]">
              Live BFS Connectivity
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight text-[#2475B9] tabular-nums">
              {kpis.connectivityPercentage}%
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="text-[11.5px] font-medium text-[#718096]">
              Active Transmission Capacity
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight text-[#32966D] tabular-nums">
              {kpis.totalFlowCapacityMLD !== null
                ? `${kpis.totalFlowCapacityMLD} MLD`
                : 'Not available'}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-[#CBD5E1]">
          <CardContent className="p-4">
            <div className="text-[11.5px] font-medium text-[#718096]">
              Failed / Out Pipelines
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight text-[#18283A] tabular-nums">
              {kpis.failedPipelines}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Network Connectivity Profile</CardTitle>
              <Badge variant="neutral">Demo Baseline + Live Now</Badge>
            </div>
            <CardDescription>
              Historical demonstration curve paired with live graph connectivity at Now
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={connectivitySeries}>
                <defs>
                  <linearGradient id="connGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2475B9" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2475B9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#EDF2F7"
                />
                <XAxis
                  dataKey="time"
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="connectivity"
                  name="Connectivity (%)"
                  stroke="#2475B9"
                  strokeWidth={2.2}
                  fill="url(#connGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Pipeline Status Distribution</CardTitle>
            <CardDescription>
              Live breakdown across {pipelines.length} network segments
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pipelineStatusDistribution}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {pipelineStatusDistribution.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Neighbourhood Route Distance & Demand</CardTitle>
            <CardDescription>
              Active Dijkstra path length (km) and demand (MLD, where available)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[290px]">
            {neighbourhoodStats.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#718096]">
                No neighbourhood nodes designated in the active dataset.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={neighbourhoodStats}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#EDF2F7"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#718096', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#718096', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={30}
                  />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="demandMLD"
                    name="Demand (MLD)"
                    fill="#3B91CE"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    dataKey="routeDistance"
                    name="Active Path (km)"
                    fill="#32966D"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pipeline Disruption History</CardTitle>
              <Badge variant="neutral">Simulated Demo Series</Badge>
            </div>
            <CardDescription>
              Illustrative monthly incidents for demonstration only
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DISRUPTION_HISTORY_DATA}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#EDF2F7"
                />
                <XAxis
                  dataKey="month"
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="leaks" name="Leaks" stackId="a" fill="#D99A32" />
                <Bar
                  dataKey="blockages"
                  name="Blockages"
                  stackId="a"
                  fill="#D9534F"
                />
                <Bar
                  dataKey="maintenance"
                  name="Maintenance"
                  stackId="a"
                  fill="#2475B9"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-12">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Performance Benchmark Telemetry</CardTitle>
              <Badge variant="neutral">Simulated Demo Series</Badge>
            </div>
            <CardDescription>
              Demonstration benchmark series — does not measure live BWSSB pressure or non-revenue water loss
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={WEEKLY_PERFORMANCE_DATA}>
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
                  tick={{ fill: '#718096', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="pressureStability"
                  name="Simulated Stability (%)"
                  stroke="#2475B9"
                  strokeWidth={2.2}
                />
                <Line
                  type="monotone"
                  dataKey="demandSatisfied"
                  name="Simulated Demand (%)"
                  stroke="#32966D"
                  strokeWidth={2.2}
                />
                <Line
                  type="monotone"
                  dataKey="waterLossPct"
                  name="Simulated Loss (%)"
                  stroke="#D9534F"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
