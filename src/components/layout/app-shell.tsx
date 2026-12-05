'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronRight,
  Droplets,
  GitBranch,
  LayoutDashboard,
  MapPinOff,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Route,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useNetwork } from '@/context/network-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { TimeAgo } from '@/components/ui/time-ago';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const NAV_GROUPS = [
  {
    section: 'Operations',
    items: [
      { href: '/', label: 'Overview', icon: LayoutDashboard },
      { href: '/simulator', label: 'Network Simulator', icon: Network },
      { href: '/pipelines', label: 'Pipeline Management', icon: GitBranch },
    ],
  },
  {
    section: 'Intelligence',
    items: [
      { href: '/affected-areas', label: 'Affected Areas', icon: MapPinOff },
      { href: '/routes', label: 'Alternative Routes', icon: Route },
      { href: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    section: 'System',
    items: [{ href: '/settings', label: 'Settings', icon: Settings }],
  },
];

const ROUTE_TITLES: Record<string, { title: string; breadcrumb: string }> = {
  '/': { title: 'Overview Dashboard', breadcrumb: 'Overview' },
  '/simulator': {
    title: 'Interactive Network Simulator',
    breadcrumb: 'Network Simulator',
  },
  '/pipelines': {
    title: 'Pipeline Management',
    breadcrumb: 'Pipeline Management',
  },
  '/affected-areas': {
    title: 'Affected Areas & Impact',
    breadcrumb: 'Affected Areas',
  },
  '/routes': {
    title: 'Alternative Route Identification',
    breadcrumb: 'Alternative Routes',
  },
  '/analytics': {
    title: 'Infrastructure Analytics',
    breadcrumb: 'Analytics',
  },
  '/settings': {
    title: 'System & Data Settings',
    breadcrumb: 'Settings',
  },
};

interface SidebarContentProps {
  isMobile?: boolean;
  pathname: string;
  sidebarCollapsed: boolean;
  affectedNeighbourhoods: number;
  disruptedPipelines: number;
  connectivityPercentage: number;
  totalFlowCapacityMLD: number | null;
  systemStatus: { label: string; dot: string; text: string };
  operatorName: string;
  operatorRole: string;
  onCloseMobile: () => void;
}

function SidebarContent({
  isMobile = false,
  pathname,
  sidebarCollapsed,
  affectedNeighbourhoods,
  disruptedPipelines,
  connectivityPercentage,
  totalFlowCapacityMLD,
  systemStatus,
  operatorName,
  operatorRole,
  onCloseMobile,
}: SidebarContentProps) {
  const collapsed = sidebarCollapsed && !isMobile;

  return (
    <div className="flex h-full flex-col bg-[#142B45] text-white select-none">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-[60px] items-center border-b border-white/10',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <Link
          href="/"
          onClick={() => isMobile && onCloseMobile()}
          className="flex items-center gap-3 min-w-0 group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2475B9] text-white shadow-xs transition-transform duration-150 group-hover:scale-[1.03]">
            <Droplets className="h-[18px] w-[18px]" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[14.5px] font-bold tracking-[0.04em] text-white leading-none">
                  AQUAGRID
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#94B3D3]">
                  SDG 6
                </span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#8BA9C8] truncate">
                Water Infrastructure SCADA
              </div>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        aria-label="Main navigation"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.section} className="space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6F90B2]">
                {group.section}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              const badgeValue =
                item.href === '/affected-areas' && affectedNeighbourhoods > 0
                  ? affectedNeighbourhoods
                  : item.href === '/pipelines' && disruptedPipelines > 0
                    ? disruptedPipelines
                    : null;

              const linkNode = (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && onCloseMobile()}
                  className={cn(
                    'group relative flex items-center rounded-[10px] py-2 text-[13px] font-medium transition-all duration-150',
                    collapsed ? 'justify-center px-2' : 'justify-between px-3',
                    active
                      ? 'bg-[#2475B9] text-white shadow-xs'
                      : 'text-[#C2D2E2] hover:bg-white/[0.07] hover:text-white'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        active
                          ? 'text-white'
                          : 'text-[#8BA9C8] group-hover:text-white'
                      )}
                    />
                    {!collapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {!collapsed && badgeValue !== null && (
                    <span
                      className={cn(
                        'ml-2 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums',
                        item.href === '/affected-areas'
                          ? 'bg-[#D9534F] text-white'
                          : 'bg-[#D99A32] text-white'
                      )}
                    >
                      {badgeValue}
                    </span>
                  )}
                  {collapsed && badgeValue !== null && (
                    <span
                      className={cn(
                        'absolute right-1.5 top-1.5 h-2 w-2 rounded-full',
                        item.href === '/affected-areas'
                          ? 'bg-[#D9534F]'
                          : 'bg-[#D99A32]'
                      )}
                    />
                  )}
                </Link>
              );

              if (collapsed) {
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                );
              }

              return linkNode;
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Operational Status & User Profile */}
      <div className="border-t border-white/10 p-3 space-y-3">
        {!collapsed ? (
          <div className="rounded-[10px] bg-white/[0.05] px-3 py-2.5 border border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'h-2 w-2 rounded-full shrink-0',
                  systemStatus.dot
                )}
              />
              <span className={cn('text-xs font-semibold', systemStatus.text)}>
                {systemStatus.label}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-2 text-[11px]">
              <div>
                <div className="text-[#8BA9C8]">Connectivity</div>
                <div className="font-semibold text-white tabular-nums">
                  {connectivityPercentage}%
                </div>
              </div>
              <div>
                <div className="text-[#8BA9C8]">Active Cap.</div>
                <div className="font-semibold text-white tabular-nums">
                  {totalFlowCapacityMLD !== null
                    ? `${totalFlowCapacityMLD} MLD`
                    : 'Not avail.'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] border border-white/10">
                  <span
                    className={cn('h-2.5 w-2.5 rounded-full', systemStatus.dot)}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right">
                {systemStatus.label} ({connectivityPercentage}%)
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        <div
          className={cn(
            'flex items-center gap-2.5 py-1',
            collapsed ? 'justify-center px-0' : 'px-1.5'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2475B9]/40 border border-white/20 text-[11px] font-semibold text-white">
            {operatorName
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {operatorName}
              </div>
              <div className="text-[11px] text-[#8BA9C8] truncate">
                {operatorRole}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeDatasetId,
    datasets,
    currentDataset,
    nodes,
    pipelines,
    activities,
    analysis,
    settings,
    globalSearch,
    setGlobalSearch,
    switchDataset,
    setSelectedNodeId,
    setSelectedPipelineId,
    runFailureSimulation,
  } = useNetwork();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const isSimulatorPage = pathname === '/simulator';
  const pageMeta = ROUTE_TITLES[pathname] ?? {
    title: 'AQUAGRID Console',
    breadcrumb: 'Dashboard',
  };

  const alertCount =
    analysis.kpis.disruptedPipelines + analysis.kpis.affectedNeighbourhoods;

  const systemStatus = useMemo(() => {
    if (analysis.kpis.affectedNeighbourhoods > 0) {
      return {
        label: 'Disruption Detected',
        dot: 'bg-[#D9534F]',
        text: 'text-[#FCA5A5]',
      };
    }
    if (analysis.kpis.disruptedPipelines > 0) {
      return {
        label: 'Rerouted Operations',
        dot: 'bg-[#D99A32]',
        text: 'text-[#FCD34D]',
      };
    }
    return {
      label: 'System Operational',
      dot: 'bg-[#32966D]',
      text: 'text-[#6EE7B7]',
    };
  }, [analysis.kpis]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { nodes: [], pipelines: [] };
    return {
      nodes: nodes
        .filter(
          (n) =>
            n.name.toLowerCase().includes(q) ||
            n.id.toLowerCase().includes(q) ||
            n.zone.toLowerCase().includes(q)
        )
        .slice(0, 4),
      pipelines: pipelines
        .filter(
          (p) =>
            p.id.toLowerCase().includes(q) ||
            p.source.toLowerCase().includes(q) ||
            p.target.toLowerCase().includes(q) ||
            p.status.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [globalSearch, nodes, pipelines]);

  const handleQuickFailureSim = () => {
    runFailureSimulation();
    if (pathname !== '/simulator') {
      router.push('/simulator');
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F5F7FA]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-all duration-200 border-r border-[#142B45]',
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]'
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            pathname={pathname}
            sidebarCollapsed={sidebarCollapsed}
            affectedNeighbourhoods={analysis.kpis.affectedNeighbourhoods}
            disruptedPipelines={analysis.kpis.disruptedPipelines}
            connectivityPercentage={analysis.kpis.connectivityPercentage}
            totalFlowCapacityMLD={analysis.kpis.totalFlowCapacityMLD}
            systemStatus={systemStatus}
            operatorName={settings.operatorName}
            operatorRole={settings.operatorRole}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#142B45]/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[256px] max-w-[82vw] h-full shadow-xl">
            <SidebarContent
              isMobile
              pathname={pathname}
              sidebarCollapsed={sidebarCollapsed}
              affectedNeighbourhoods={analysis.kpis.affectedNeighbourhoods}
              disruptedPipelines={analysis.kpis.disruptedPipelines}
              connectivityPercentage={analysis.kpis.connectivityPercentage}
              totalFlowCapacityMLD={analysis.kpis.totalFlowCapacityMLD}
              systemStatus={systemStatus}
              operatorName={settings.operatorName}
              operatorRole={settings.operatorRole}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-3 border-b border-[#E4EAF0] bg-white px-4 sm:px-6">
          {/* Left: Toggle + Title & Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 1024) {
                      setMobileMenuOpen((v) => !v);
                    } else {
                      setSidebarCollapsed((v) => !v);
                    }
                  }}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E4EAF0] bg-white text-[#4A5568] transition-colors hover:bg-[#F5F7FA] hover:text-[#18283A] cursor-pointer"
                  aria-label="Toggle sidebar"
                >
                  <span className="lg:hidden">
                    <Menu className="h-4 w-4" />
                  </span>
                  <span className="hidden lg:inline-flex">
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="h-4 w-4" />
                    ) : (
                      <PanelLeftClose className="h-4 w-4" />
                    )}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              </TooltipContent>
            </Tooltip>

            <div className="hidden sm:block h-5 w-px bg-[#E4EAF0]" />

            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1 text-[10.5px] font-medium text-[#718096]">
                <span>AQUAGRID</span>
                <ChevronRight className="h-3 w-3 text-[#A0AEC0]" />
                <span className="text-[#2475B9] font-semibold">
                  {pageMeta.breadcrumb}
                </span>
              </div>
              <h1 className="text-sm sm:text-[15px] font-semibold tracking-[-0.01em] text-[#18283A] truncate">
                {pageMeta.title}
              </h1>
            </div>
          </div>

          {/* Center/Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Global Search */}
            <div className="relative hidden md:block w-52 xl:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search nodes, PL-101..."
                className="h-8 w-full rounded-[8px] border border-[#E4EAF0] bg-[#F5F7FA] pl-8 pr-3 text-xs text-[#18283A] placeholder:text-[#718096] transition-colors focus:border-[#2475B9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2475B9]/20"
                aria-label="Global network search"
              />
              {searchFocused &&
                globalSearch.trim().length > 0 &&
                (searchResults.nodes.length > 0 ||
                  searchResults.pipelines.length > 0) && (
                  <div className="absolute left-0 right-0 top-9 z-50 rounded-[12px] border border-[#E4EAF0] bg-white p-2 shadow-lg">
                    {searchResults.nodes.length > 0 && (
                      <div className="mb-1">
                        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#718096]">
                          Locations
                        </div>
                        {searchResults.nodes.map((node) => (
                          <button
                            key={node.id}
                            type="button"
                            onMouseDown={() => {
                              setSelectedNodeId(node.id);
                              setSelectedPipelineId(null);
                              router.push('/simulator');
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-[#F5F7FA]"
                          >
                            <span className="font-medium text-[#18283A] truncate">
                              {node.name}
                            </span>
                            <span className="ml-2 rounded bg-[#F5F7FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#718096]">
                              {node.id}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.pipelines.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#718096]">
                          Pipelines
                        </div>
                        {searchResults.pipelines.map((pipe) => (
                          <button
                            key={pipe.id}
                            type="button"
                            onMouseDown={() => {
                              setSelectedPipelineId(pipe.id);
                              setSelectedNodeId(null);
                              router.push('/simulator');
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-[#F5F7FA]"
                          >
                            <span className="font-medium text-[#18283A]">
                              {pipe.id} ({pipe.source} → {pipe.target})
                            </span>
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
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* Network Selector */}
            <div className="hidden sm:block w-44 xl:w-52">
              <Select
                value={activeDatasetId}
                onChange={(e) => switchDataset(e.target.value)}
                aria-label="Select water distribution network"
                className="h-8 text-xs font-medium bg-[#F5F7FA]"
              >
                {Object.values(datasets).map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.name}
                  </option>
                ))}
              </Select>
            </div>

            {/* Run Failure Simulation Quick Action (non-simulator pages) */}
            {!isSimulatorPage && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleQuickFailureSim}
                className="hidden xl:inline-flex border-[#D99A32]/40 text-[#996510] hover:bg-[#D99A32]/10"
              >
                <Play className="h-3.5 w-3.5" />
                Run Failure Sim
              </Button>
            )}

            {/* Last Updated */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="hidden 2xl:flex items-center gap-1.5 rounded-[8px] border border-[#E4EAF0] bg-[#F5F7FA] px-2.5 py-1.5 text-[11px] font-medium text-[#718096] tabular-nums">
                  <Activity className="h-3.5 w-3.5 text-[#32966D]" />
                  <span>
                    <TimeAgo iso={currentDataset.lastUpdated} />
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                Last telemetry state update for {currentDataset.name}
              </TooltipContent>
            </Tooltip>

            <div className="hidden sm:block h-5 w-px bg-[#E4EAF0]" />

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    className="relative inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E4EAF0] bg-white text-[#4A5568] transition-colors hover:bg-[#F5F7FA] hover:text-[#18283A] cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {alertCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9534F] px-1 text-[10px] font-bold text-white tabular-nums">
                        {alertCount}
                      </span>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>System alerts & activity</TooltipContent>
              </Tooltip>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-50 w-80 sm:w-96 rounded-[12px] border border-[#E4EAF0] bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#E4EAF0] px-4 py-3">
                      <span className="text-xs font-semibold text-[#18283A]">
                        System Alerts & Activity
                      </span>
                      <Badge variant={alertCount > 0 ? 'danger' : 'success'}>
                        {alertCount > 0
                          ? `${alertCount} Active Issue(s)`
                          : 'All Nominal'}
                      </Badge>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#E4EAF0]">
                      {activities.slice(0, 6).map((act) => (
                        <div
                          key={act.id}
                          className="px-4 py-3 transition-colors hover:bg-[#F8FAFC]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18283A]">
                              {act.severity === 'critical' ||
                              act.severity === 'warning' ? (
                                <AlertTriangle
                                  className={cn(
                                    'h-3.5 w-3.5 shrink-0',
                                    act.severity === 'critical'
                                      ? 'text-[#D9534F]'
                                      : 'text-[#D99A32]'
                                  )}
                                />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#32966D]" />
                              )}
                              <span>{act.title}</span>
                            </div>
                            <span className="text-[10px] text-[#718096] whitespace-nowrap tabular-nums">
                              <TimeAgo iso={act.timestamp} />
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#718096] leading-relaxed">
                            {act.description}
                          </p>
                        </div>
                      ))}
                      {activities.length === 0 && (
                        <div className="px-4 py-6 text-center text-xs text-[#718096]">
                          No recent telemetry events.
                        </div>
                      )}
                    </div>
                    <div className="border-t border-[#E4EAF0] px-4 py-2.5 flex justify-between items-center bg-[#F8FAFC] rounded-b-[12px]">
                      <Link
                        href="/affected-areas"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-medium text-[#2475B9] hover:underline"
                      >
                        View Affected Areas
                      </Link>
                      <Link
                        href="/simulator"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-medium text-[#2475B9] hover:underline"
                      >
                        Open Simulator
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Avatar */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/settings"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#142B45] text-[11px] font-semibold text-white transition-colors hover:bg-[#1E3D61]"
                >
                  {settings.operatorName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </Link>
              </TooltipTrigger>
              <TooltipContent>
                {settings.operatorName} · {settings.operatorRole}
              </TooltipContent>
            </Tooltip>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main
          className={cn(
            'flex-1 w-full mx-auto',
            isSimulatorPage
              ? 'p-3 sm:p-4 max-w-none'
              : 'p-4 sm:p-6 max-w-[1560px]'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
