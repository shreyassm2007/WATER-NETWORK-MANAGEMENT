'use client';

import React, { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { cn } from '@/lib/utils';
import type { PipelineStatus } from '@/types/network';

export interface PipelineEdgeData extends Record<string, unknown> {
  pipelineId: string;
  length: number;
  capacity: number;
  status: PipelineStatus;
  isOnHighlightedRoute: boolean;
  isOnTraversalTree: boolean;
  animateFlow: boolean;
  showLabel: boolean;
}

export type PipelineFlowEdge = Edge<PipelineEdgeData, 'pipelineEdge'>;

export const PipelineEdgeComponent = memo(function PipelineEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<PipelineFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const status = data?.status ?? 'active';
  const isHighlighted = data?.isOnHighlightedRoute ?? false;
  const isTraversal = data?.isOnTraversalTree ?? false;
  const animateFlow = data?.animateFlow ?? true;
  const showLabel = data?.showLabel ?? true;

  let stroke = '#3B91CE';
  let strokeWidth = selected ? 3.2 : 2.2;
  let strokeDasharray: string | undefined;
  let extraClass = '';

  if (status === 'blocked') {
    stroke = '#D9534F';
    strokeWidth = selected ? 3.8 : 2.8;
    strokeDasharray = '6 5';
  } else if (status === 'leaking') {
    stroke = '#D99A32';
    strokeWidth = selected ? 3.8 : 2.8;
    strokeDasharray = '5 4';
  } else if (status === 'maintenance') {
    stroke = '#718096';
    strokeWidth = selected ? 3.4 : 2.5;
    strokeDasharray = '3 5';
  } else if (isHighlighted) {
    stroke = '#32966D';
    strokeWidth = 3.8;
    if (animateFlow) extraClass = 'aquagrid-flow-edge';
  } else if (isTraversal) {
    stroke = '#2475B9';
    strokeWidth = 3.2;
  } else if (selected) {
    stroke = '#2475B9';
  } else if (animateFlow) {
    extraClass = 'aquagrid-flow-edge';
  }

  const showDetailed = selected || isHighlighted || status !== 'active';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        className={extraClass}
        style={{
          stroke,
          strokeWidth,
          strokeDasharray,
          transition: 'stroke 0.2s ease, stroke-width 0.2s ease',
        }}
      />
      {(showLabel || showDetailed) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={cn(
              'nodrag nopan rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums shadow-2xs transition-all duration-150 cursor-pointer hover:scale-105',
              status === 'blocked'
                ? 'border-[#D9534F] bg-[#FFF5F5] text-[#B43834]'
                : status === 'leaking'
                  ? 'border-[#D99A32] bg-[#FFFBEB] text-[#9B6610]'
                  : status === 'maintenance'
                    ? 'border-[#718096] bg-[#F5F7FA] text-[#4A5568]'
                    : isHighlighted
                      ? 'border-[#32966D] bg-[#ECFDF5] text-[#237050]'
                      : selected
                        ? 'border-[#2475B9] bg-[#EBF5FF] text-[#1F65A1]'
                        : 'border-[#E4EAF0] bg-white/95 text-[#4A5568] hover:border-[#2475B9] hover:text-[#18283A]'
            )}
          >
            {data?.pipelineId}
            {showDetailed && status === 'active' && data?.length ? (
              <span className="ml-1 opacity-75">· {data.length}km</span>
            ) : null}
            {status !== 'active' && (
              <span className="ml-1 uppercase">· {status}</span>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});
