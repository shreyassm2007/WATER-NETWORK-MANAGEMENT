'use client';

import React from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { useNetwork } from '@/context/network-context';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function DatasetInfoCard() {
  const { currentDataset, analysis } = useNetwork();
  const { metadata } = currentDataset;

  const isSimulated = metadata.dataType === 'Simulated demo';

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#142B45]/8 text-[#142B45]">
              <Database className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle>Dataset Information & Provenance</CardTitle>
              <CardDescription>
                Origin, verification status, and operational data availability
              </CardDescription>
            </div>
          </div>

          <Badge variant={isSimulated ? 'warning' : 'success'}>
            {isSimulated ? (
              <ShieldAlert className="h-3 w-3" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            {metadata.verificationStatus}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-[10px] border border-[#E4EAF0] bg-[#F8FAFC] p-3.5 text-xs">
          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Dataset Name
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A]">
              {metadata.datasetName}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Data Source
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A]">
              {metadata.dataSource}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Data Type
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A]">
              {metadata.dataType}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Import / Reference Date
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A] tabular-nums">
              {metadata.importDate}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Nodes / Pipelines
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A] tabular-nums">
              {analysis.kpis.totalNodes} nodes · {analysis.kpis.totalPipelines}{' '}
              pipelines
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Geographical Features
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A] tabular-nums">
              {analysis.kpis.geographicalFeatures}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Operational Telemetry
            </div>
            <div className="mt-0.5 font-semibold text-[#18283A]">
              {isSimulated
                ? 'Simulated (Demo only)'
                : analysis.kpis.pipelinesWithUnknownCapacity > 0
                  ? 'Not available (Partial)'
                  : 'Supplied in dataset'}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] font-medium text-[#718096]">
              Source Reference
            </div>
            <a
              href={metadata.sourceWebsite}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#2475B9] hover:underline truncate max-w-full"
            >
              <span>OpenCity / Portal</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-[10px] border border-[#E4EAF0] bg-white px-3.5 py-2.5 text-[11.5px] text-[#718096]">
          <Info className="h-4 w-4 shrink-0 text-[#2475B9] mt-0.5" />
          <div>
            <span className="font-semibold text-[#18283A]">
              Accuracy Notice:{' '}
            </span>
            {metadata.operationalDataNote} AQUAGRID performs simplified graph
            connectivity and shortest-path routing only; it does not measure
            live water pressure, actual flow rate, leakage volume, or real-time
            BWSSB operational status.
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
