'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useNetwork } from '@/context/network-context';
import { DatasetInfoCard } from '@/components/data/dataset-info-card';
import { GeospatialImportPanel } from '@/components/data/geospatial-import-panel';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';

export default function SettingsPage() {
  const {
    currentDataset,
    datasets,
    settings,
    updateSettings,
    exportNetworkJSON,
    resetNetwork,
    clearImportedDatasets,
    clearActivities,
  } = useNetwork();

  const [operatorName, setOperatorName] = useState(settings.operatorName);
  const [operatorRole, setOperatorRole] = useState(settings.operatorRole);
  const [autoReroute, setAutoReroute] = useState(settings.autoRerouteOnFailure);
  const [animateFlow, setAnimateFlow] = useState(settings.animateWaterFlow);
  const [showLabels, setShowLabels] = useState(settings.showPipelineLabels);
  const [threshold, setThreshold] = useState(
    String(settings.alertThresholdConnectivity)
  );

  const [copied, setCopied] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearImportedOpen, setConfirmClearImportedOpen] =
    useState(false);
  const [confirmClearLogOpen, setConfirmClearLogOpen] = useState(false);

  const importedCount = Object.values(datasets).filter(
    (d) => d.metadata?.isImported
  ).length;

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      operatorName: operatorName.trim() || 'Elena Vance',
      operatorRole: operatorRole.trim() || 'Network Administrator',
      autoRerouteOnFailure: autoReroute,
      animateWaterFlow: animateFlow,
      showPipelineLabels: showLabels,
      alertThresholdConnectivity: Math.min(
        100,
        Math.max(50, Number(threshold) || 95)
      ),
    });
  };

  const handleDownloadJSON = () => {
    const json = exportNetworkJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentDataset.id}-aquagrid.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported dataset as JSON');
  };

  const handleCopyJSON = async () => {
    try {
      await navigator.clipboard.writeText(exportNetworkJSON());
      setCopied(true);
      toast.success('Copied dataset JSON to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard write unavailable in this browser context');
    }
  };

  return (
    <div className="space-y-6">
      {/* Dataset Information & Provenance */}
      <DatasetInfoCard />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Real-World Geospatial & Tabular Importer */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>
              Import Real-World Water Infrastructure Data (KML / GeoJSON / CSV / JSON)
            </CardTitle>
            <CardDescription>
              Upload public BWSSB / OpenCity KML or GeoJSON files, configure endpoint snapping tolerance, and validate graph connectivity before saving to LocalStorage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GeospatialImportPanel />
          </CardContent>
        </Card>

        {/* Right Column: Preferences + LocalStorage Actions */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>LocalStorage Data Management</CardTitle>
              <CardDescription>
                Export the active dataset, reset to the simulated demo baseline, or clear imported datasets ({importedCount} imported).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2.5">
              <Button variant="default" size="sm" onClick={handleDownloadJSON}>
                <Download className="h-3.5 w-3.5" />
                Export dataset as JSON
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopyJSON}>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#32966D]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Copied' : 'Copy JSON'}
              </Button>
              <Button
                variant="warning"
                size="sm"
                onClick={() => setConfirmResetOpen(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to demo dataset
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={importedCount === 0}
                onClick={() => setConfirmClearImportedOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear imported dataset
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmClearLogOpen(true)}
              >
                Clear Activity Log
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Operator & Simulator Preferences</CardTitle>
              <CardDescription>
                Persisted locally in your browser via LocalStorage.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePreferences} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#18283A]">
                      Operator Name
                    </label>
                    <Input
                      value={operatorName}
                      onChange={(e) => setOperatorName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#18283A]">
                      Role / Title
                    </label>
                    <Input
                      value={operatorRole}
                      onChange={(e) => setOperatorRole(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#18283A]">
                    Connectivity Alert Threshold (%)
                  </label>
                  <Input
                    type="number"
                    min="50"
                    max="100"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center justify-between rounded-[10px] border border-[#E4EAF0] p-3 cursor-pointer hover:bg-[#F8FAFC]">
                    <div>
                      <div className="text-xs font-semibold text-[#18283A]">
                        Auto-Highlight Alternative Route on Failure
                      </div>
                      <div className="text-[11px] text-[#718096]">
                        Automatically renders green Dijkstra bypass paths.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={autoReroute}
                      onChange={(e) => setAutoReroute(e.target.checked)}
                      className="h-4 w-4 accent-[#2475B9]"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-[10px] border border-[#E4EAF0] p-3 cursor-pointer hover:bg-[#F8FAFC]">
                    <div>
                      <div className="text-xs font-semibold text-[#18283A]">
                        Animate Active Pipeline Flow
                      </div>
                      <div className="text-[11px] text-[#718096]">
                        Subtle directional flow dash along active edges.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={animateFlow}
                      onChange={(e) => setAnimateFlow(e.target.checked)}
                      className="h-4 w-4 accent-[#2475B9]"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-[10px] border border-[#E4EAF0] p-3 cursor-pointer hover:bg-[#F8FAFC]">
                    <div>
                      <div className="text-xs font-semibold text-[#18283A]">
                        Show Pipeline ID Badges on Canvas
                      </div>
                      <div className="text-[11px] text-[#718096]">
                        Display pipeline identifiers across network links.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={showLabels}
                      onChange={(e) => setShowLabels(e.target.checked)}
                      className="h-4 w-4 accent-[#2475B9]"
                    />
                  </label>
                </div>

                <Button type="submit">
                  <Save className="h-4 w-4" />
                  Save Preferences
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset to Demo Dataset?"
        description="This restores the seeded demonstration baseline and clears simulated disruptions."
        confirmLabel="Reset to Demo"
        variant="warning"
        onConfirm={resetNetwork}
      />

      <ConfirmDialog
        open={confirmClearImportedOpen}
        onOpenChange={setConfirmClearImportedOpen}
        title="Clear Imported Datasets?"
        description="This removes all user-imported KML/GeoJSON/CSV/JSON datasets from LocalStorage and activates the demo dataset."
        confirmLabel="Clear Imported"
        variant="destructive"
        onConfirm={clearImportedDatasets}
      />

      <ConfirmDialog
        open={confirmClearLogOpen}
        onOpenChange={setConfirmClearLogOpen}
        title="Clear Telemetry Activity Log?"
        description="This clears all recent system activity entries for the active dataset."
        confirmLabel="Clear Log"
        onConfirm={clearActivities}
      />
    </div>
  );
}
