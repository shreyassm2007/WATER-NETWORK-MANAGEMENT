'use client';

import React, { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Cylinder, Droplets, Factory, Gauge, Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NodeStatus, NodeType } from '@/types/network';

export interface WaterNodeData extends Record<string, unknown> {
  id: string;
  name: string;
  nodeType: NodeType;
  status: NodeStatus;
  zone: string;
  capacityMLD?: number | null;
  population?: number | null;
  isAffected: boolean;
  isOnHighlightedRoute: boolean;
  isTraversalHighlighted: boolean;
  isSearchMatch: boolean;
  traversalStep?: number;
}

export type WaterFlowNode = Node<WaterNodeData, 'waterNode'>;

const TYPE_META: Record<
  NodeType,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
    leftBorder: string;
  }
> = {
  reservoir: {
    label: 'Central Reservoir',
    icon: Droplets,
    accentBg: 'bg-[#2475B9]/10',
    accentText: 'text-[#2475B9]',
    leftBorder: 'border-l-[#2475B9]',
  },
  treatment: {
    label: 'Treatment Plant',
    icon: Factory,
    accentBg: 'bg-[#3B91CE]/10',
    accentText: 'text-[#2475B9]',
    leftBorder: 'border-l-[#3B91CE]',
  },
  pumping: {
    label: 'Pumping Station',
    icon: Gauge,
    accentBg: 'bg-[#5B4B8A]/10',
    accentText: 'text-[#5B4B8A]',
    leftBorder: 'border-l-[#5B4B8A]',
  },
  tank: {
    label: 'Water Tank',
    icon: Cylinder,
    accentBg: 'bg-[#142B45]/8',
    accentText: 'text-[#142B45]',
    leftBorder: 'border-l-[#142B45]',
  },
  neighbourhood: {
    label: 'Neighbourhood',
    icon: Home,
    accentBg: 'bg-[#32966D]/10',
    accentText: 'text-[#257855]',
    leftBorder: 'border-l-[#32966D]',
  },
};

export const WaterNodeComponent = memo(function WaterNodeComponent({
  data,
  selected,
}: NodeProps<WaterFlowNode>) {
  const meta = TYPE_META[data.nodeType];
  const Icon = meta.icon;

  const isOffline = data.status === 'offline';
  const isCritical = data.isAffected || isOffline;

  const statusLabel = data.isAffected
    ? 'Disconnected'
    : data.status === 'operational'
      ? 'Operational'
      : data.status === 'degraded'
        ? 'Degraded'
        : 'Offline';

  const statusDotClass = isCritical
    ? 'bg-[#D9534F]'
    : data.status === 'degraded'
      ? 'bg-[#D99A32]'
      : 'bg-[#32966D]';

  const statusTextClass = isCritical
    ? 'text-[#B43834]'
    : data.status === 'degraded'
      ? 'text-[#9B6610]'
      : 'text-[#237050]';

  return (
    <div
      className={cn(
        'group relative w-[214px] rounded-[11px] border border-l-[3.5px] bg-white px-3.5 py-2.5 shadow-[0_1px_3px_rgba(20,43,69,0.06),0_4px_10px_rgba(20,43,69,0.03)] transition-all duration-150 hover:shadow-[0_4px_14px_rgba(20,43,69,0.10)]',
        isCritical
          ? 'border-[#D9534F] border-l-[#D9534F] bg-[#FFF9F9] ring-2 ring-[#D9534F]/15'
          : data.isOnHighlightedRoute
            ? 'border-[#32966D] border-l-[#32966D] ring-2 ring-[#32966D]/20'
            : data.isTraversalHighlighted
              ? 'border-[#2475B9] border-l-[#2475B9] ring-2 ring-[#2475B9]/20'
              : data.isSearchMatch
                ? 'border-[#D99A32] border-l-[#D99A32] ring-2 ring-[#D99A32]/25'
                : selected
                  ? 'border-[#2475B9] border-l-[#2475B9] ring-2 ring-[#2475B9]/20'
                  : cn('border-[#E4EAF0] hover:border-[#B6C8DA]', meta.leftBorder)
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#2475B9] transition-transform group-hover:scale-110"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#2475B9] transition-transform group-hover:scale-110"
      />

      {typeof data.traversalStep === 'number' && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#142B45] px-1.5 text-[10px] font-bold text-white shadow-xs tabular-nums">
          #{data.traversalStep}
        </span>
      )}

      <div className="flex items-start gap-2.5">
        <div
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] mt-0.5',
            isCritical ? 'bg-[#D9534F]/12 text-[#D9534F]' : meta.accentBg,
            !isCritical && meta.accentText
          )}
        >
          <Icon className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1.5">
            <span className="rounded bg-[#F5F7FA] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#4A5568] border border-[#E4EAF0]">
              {data.id}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold">
              <span className={cn('h-1.5 w-1.5 rounded-full', statusDotClass)} />
              <span className={statusTextClass}>{statusLabel}</span>
            </span>
          </div>

          <div
            className="mt-1 truncate text-[12.5px] font-semibold tracking-[-0.01em] text-[#18283A]"
            title={data.name}
          >
            {data.name}
          </div>

          <div className="mt-0.5 flex items-center justify-between text-[10.5px] text-[#718096]">
            <span className="truncate">{meta.label}</span>
            {data.nodeType === 'neighbourhood' &&
            typeof data.population === 'number' ? (
              <span className="ml-1 shrink-0 font-semibold text-[#18283A] tabular-nums">
                {(data.population / 1000).toFixed(1)}k pop
              </span>
            ) : typeof data.capacityMLD === 'number' ? (
              <span className="ml-1 shrink-0 font-semibold text-[#18283A] tabular-nums">
                {data.capacityMLD} MLD
              </span>
            ) : (
              <span className="ml-1 shrink-0 text-[10px] text-[#94A3B8]">
                N/A
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
