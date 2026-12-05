'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Network,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { PUBLIC_DATA_RESOURCES } from '@/data/seed-network';
import { useNetwork } from '@/context/network-context';
import {
  validateAndPreviewImport,
  type ImportFormat,
  type ImportPreviewResult,
} from '@/lib/importer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import type { DataOriginType } from '@/types/network';

const SYNTHETIC_TEST_GEOJSON = JSON.stringify(
  {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Source Reservoir (Test)',
          type: 'reservoir',
          zone: 'Test Basin',
          capacity_mld: 120,
        },
        geometry: { type: 'Point', coordinates: [77.5412, 12.8745] },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Treatment Plant (Test)',
          type: 'treatment',
          zone: 'Test North',
        },
        geometry: { type: 'Point', coordinates: [77.575, 12.935] },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Pumping Station (Test)',
          type: 'pumping',
          zone: 'Test Central',
        },
        geometry: { type: 'Point', coordinates: [77.5946, 12.9716] },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Ward A (Test)',
          type: 'neighbourhood',
          zone: 'Test Ward A',
        },
        geometry: { type: 'Point', coordinates: [77.6388, 12.9912] },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Trunk 1',
          diameter_mm: 900,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [77.5412, 12.8745],
            [77.575, 12.935],
          ],
        },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Feeder 2',
          diameter_mm: 600,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [77.575, 12.935],
            [77.5946, 12.9716],
          ],
        },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Distribution 3',
          diameter_mm: 450,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [77.5946, 12.9716],
            [77.6388, 12.9912],
          ],
        },
      },
      {
        type: 'Feature',
        properties: {
          name: 'Synthetic Redundant Bypass 4',
          diameter_mm: 500,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [77.575, 12.935],
            [77.615, 12.981],
            [77.6388, 12.9912],
          ],
        },
      },
    ],
  },
  null,
  2
);

export function GeospatialImportPanel({
  onImportConfirmed,
}: {
  onImportConfirmed?: () => void;
}) {
  const router = useRouter();
  const { confirmImportedDataset } = useNetwork();

  const [rawContent, setRawContent] = useState('');
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [format, setFormat] = useState<ImportFormat>('auto');
  const [snappingTolerance, setSnappingTolerance] = useState('25');
  const [datasetName, setDatasetName] = useState(
    'Bengaluru BWSSB Geographical Reference'
  );
  const [dataSource, setDataSource] = useState('OpenCity / BWSSB');
  const [sourceWebsite, setSourceWebsite] = useState(
    'https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru'
  );
  const [dataType, setDataType] = useState<DataOriginType>(
    'Real-world reference'
  );

  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const baseName = file.name.replace(/\.[^.]+$/, '');
    setDatasetName(baseName);

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setRawContent(content);
      const res = validateAndPreviewImport(
        content,
        {
          format,
          snappingToleranceMeters: Number(snappingTolerance) || 25,
          datasetName: baseName,
          dataSource,
          sourceWebsite,
          dataType,
        },
        file.name
      );
      setPreview(res);
    };
    reader.readAsText(file);
  };

  const handleRunPreview = () => {
    const res = validateAndPreviewImport(
      rawContent,
      {
        format,
        snappingToleranceMeters: Number(snappingTolerance) || 25,
        datasetName,
        dataSource,
        sourceWebsite,
        dataType,
      },
      fileName
    );
    setPreview(res);
  };

  const handleLoadSyntheticTest = () => {
    setFileName('synthetic-test-network.geojson');
    setFormat('geojson');
    setDatasetName('Synthetic Test GeoJSON (Importer Verification)');
    setDataSource('AQUAGRID Synthetic Test Geometry');
    setSourceWebsite(
      'https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru'
    );
    setDataType('Simulated demo');
    setRawContent(SYNTHETIC_TEST_GEOJSON);
    const res = validateAndPreviewImport(
      SYNTHETIC_TEST_GEOJSON,
      {
        format: 'geojson',
        snappingToleranceMeters: Number(snappingTolerance) || 25,
        datasetName: 'Synthetic Test GeoJSON (Importer Verification)',
        dataSource: 'AQUAGRID Synthetic Test Geometry',
        sourceWebsite:
          'https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru',
        dataType: 'Simulated demo',
      },
      'synthetic-test-network.geojson'
    );
    setPreview(res);
  };

  const handleConfirm = () => {
    if (!preview?.ok || !preview.previewDataset) return;
    confirmImportedDataset(preview.previewDataset);
    setPreview(null);
    setRawContent('');
    setFileName(undefined);
    onImportConfirmed?.();
  };

  return (
    <div className="space-y-5">
      {/* Public Reference Portals */}
      <div className="rounded-[10px] border border-[#E4EAF0] bg-[#F8FAFC] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#18283A]">
            Official Public Bengaluru & National Water Data Portals
          </span>
          <Badge variant="info">Reference Links</Badge>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {PUBLIC_DATA_RESOURCES.map((res) => (
            <a
              key={res.url}
              href={res.url}
              target="_blank"
              rel="noreferrer"
              className="group rounded-[8px] border border-[#E4EAF0] bg-white p-2.5 transition-all hover:border-[#2475B9]"
            >
              <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#2475B9]">
                <span className="truncate">{res.provider}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-75 group-hover:opacity-100" />
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#18283A] line-clamp-1">
                {res.name}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[#718096]">
                Formats: {res.formats}
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Upload & Metadata Form */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Dataset Name
          </label>
          <Input
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            placeholder="e.g., BWSSB Feeder Lines (East)"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Data Source / Agency
          </label>
          <Input
            value={dataSource}
            onChange={(e) => setDataSource(e.target.value)}
            placeholder="e.g., OpenCity / BWSSB"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#18283A]">
            Source Website URL
          </label>
          <Input
            value={sourceWebsite}
            onChange={(e) => setSourceWebsite(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#18283A]">
              Format
            </label>
            <Select
              value={format}
              onChange={(e) => setFormat(e.target.value as ImportFormat)}
            >
              <option value="auto">Auto</option>
              <option value="kml">KML</option>
              <option value="geojson">GeoJSON</option>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#18283A]">
              Snap (m)
            </label>
            <Input
              type="number"
              min="0"
              max="500"
              value={snappingTolerance}
              onChange={(e) => setSnappingTolerance(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#18283A]">
              Data Type
            </label>
            <Select
              value={dataType}
              onChange={(e) => setDataType(e.target.value as DataOriginType)}
            >
              <option value="Real-world reference">Real-world</option>
              <option value="Simulated demo">Simulated</option>
              <option value="Mixed / User imported">Mixed</option>
            </Select>
          </div>
        </div>
      </div>

      {/* File Upload + Paste Area */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload KML / GeoJSON / CSV / JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".kml,.geojson,.csv,.json,application/vnd.google-earth.kml+xml,application/geo+json,text/csv,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            {fileName && (
              <Badge variant="neutral">Loaded: {fileName}</Badge>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLoadSyntheticTest}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2475B9]" />
            Load Synthetic Test GeoJSON
          </Button>
        </div>

        <textarea
          rows={6}
          value={rawContent}
          onChange={(e) => setRawContent(e.target.value)}
          placeholder="Paste KML XML, GeoJSON FeatureCollection, CSV (source,target,...), or AQUAGRID JSON here..."
          className="w-full rounded-[10px] border border-[#E4EAF0] bg-[#F8FAFC] p-3 font-mono text-xs text-[#18283A] focus:border-[#2475B9] focus:bg-white focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#718096]">
            Endpoint snapping connects nearby endpoints within{' '}
            <strong className="text-[#18283A]">{snappingTolerance || 25}m</strong>{' '}
            without creating false intersections on crossing lines.
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRunPreview}
          >
            <FileUp className="h-3.5 w-3.5" />
            Validate & Preview Import
          </Button>
        </div>
      </div>

      {/* Validation & Preview Report */}
      {preview && (
        <div className="rounded-[12px] border border-[#E4EAF0] bg-white p-4 space-y-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4EAF0] pb-2.5">
            <div className="flex items-center gap-2">
              {preview.ok ? (
                <CheckCircle2 className="h-4 w-4 text-[#32966D]" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#D9534F]" />
              )}
              <span className="text-xs font-bold text-[#18283A]">
                Import Validation Preview ({preview.detectedFormat.toUpperCase()})
              </span>
            </div>
            <Badge variant={preview.ok ? 'success' : 'danger'}>
              {preview.ok ? 'Ready to Import' : 'Validation Failed'}
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            <div className="rounded-lg border border-[#E4EAF0] bg-[#F8FAFC] p-2">
              <div className="text-[10px] text-[#718096]">Geo Features</div>
              <div className="text-sm font-bold text-[#18283A] tabular-nums">
                {preview.stats.geographicalFeatures}
              </div>
            </div>
            <div className="rounded-lg border border-[#E4EAF0] bg-[#F8FAFC] p-2">
              <div className="text-[10px] text-[#718096]">Nodes</div>
              <div className="text-sm font-bold text-[#2475B9] tabular-nums">
                {preview.stats.nodesCreated}
              </div>
            </div>
            <div className="rounded-lg border border-[#E4EAF0] bg-[#F8FAFC] p-2">
              <div className="text-[10px] text-[#718096]">Pipelines</div>
              <div className="text-sm font-bold text-[#32966D] tabular-nums">
                {preview.stats.pipelinesCreated}
              </div>
            </div>
            <div className="rounded-lg border border-[#E4EAF0] bg-[#F8FAFC] p-2">
              <div className="text-[10px] text-[#718096]">Snapped</div>
              <div className="text-sm font-bold text-[#18283A] tabular-nums">
                {preview.stats.snappedMerges}
              </div>
            </div>
            <div className="rounded-lg border border-[#E4EAF0] bg-[#F8FAFC] p-2">
              <div className="text-[10px] text-[#718096]">Components</div>
              <div className="text-sm font-bold text-[#18283A] tabular-nums">
                {preview.stats.disconnectedComponents}
              </div>
            </div>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded-lg border border-[#D9534F]/40 bg-[#FFF5F5] p-3 space-y-1">
              <div className="text-xs font-semibold text-[#B43834]">
                Errors ({preview.errors.length})
              </div>
              {preview.errors.map((err, i) => (
                <div key={i} className="text-xs text-[#B43834]">
                  • {err}
                </div>
              ))}
            </div>
          )}

          {preview.warnings.length > 0 && (
            <div className="rounded-lg border border-[#D99A32]/40 bg-[#FFFBEB] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9B6610]">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Warnings ({preview.warnings.length})</span>
              </div>
              {preview.warnings.map((w, i) => (
                <div key={i} className="text-xs text-[#92610E]">
                  • {w}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreview(null)}
            >
              Discard Preview
            </Button>
            {preview.ok && (
              <>
                <Button
                  type="button"
                  variant="success"
                  size="sm"
                  onClick={handleConfirm}
                >
                  Confirm & Save Dataset
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => {
                    handleConfirm();
                    router.push('/simulator');
                  }}
                >
                  <Network className="h-3.5 w-3.5" />
                  Save & Open in Simulator
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
