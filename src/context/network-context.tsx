'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { toast } from 'sonner';
import { DEMO_SCENARIOS, INITIAL_DATASETS } from '@/data/seed-network';
import { analyzeNetwork, findShortestPath } from '@/lib/graph';
import type {
  ActivityLog,
  NetworkAnalysis,
  NetworkDataset,
  NodeType,
  PathResult,
  Pipeline,
  PipelineStatus,
  WaterNode,
} from '@/types/network';

const STORAGE_KEY = 'aquagrid_network_store_v2';

export interface AppSettings {
  autoRerouteOnFailure: boolean;
  animateWaterFlow: boolean;
  showPipelineLabels: boolean;
  operatorName: string;
  operatorRole: string;
  alertThresholdConnectivity: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  autoRerouteOnFailure: true,
  animateWaterFlow: true,
  showPipelineLabels: true,
  operatorName: 'Elena Vance',
  operatorRole: 'Network Administrator',
  alertThresholdConnectivity: 95,
};

interface PersistedState {
  activeDatasetId: string;
  datasets: Record<string, NetworkDataset>;
  settings: AppSettings;
}

interface NetworkContextValue {
  isHydrated: boolean;
  activeDatasetId: string;
  datasets: Record<string, NetworkDataset>;
  currentDataset: NetworkDataset;
  nodes: WaterNode[];
  pipelines: Pipeline[];
  activities: ActivityLog[];
  analysis: NetworkAnalysis;
  settings: AppSettings;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  selectedPipelineId: string | null;
  setSelectedPipelineId: (id: string | null) => void;
  highlightedRoute: PathResult | null;
  setHighlightedRoute: (route: PathResult | null) => void;
  traversalPreview: {
    algorithm: 'BFS' | 'DFS';
    order: string[];
    treePipelineIds: string[];
  } | null;
  setTraversalPreview: (
    preview: {
      algorithm: 'BFS' | 'DFS';
      order: string[];
      treePipelineIds: string[];
    } | null
  ) => void;

  switchDataset: (datasetId: string) => void;
  addNode: (type: NodeType, custom?: Partial<WaterNode>) => WaterNode;
  updateNode: (id: string, updates: Partial<WaterNode>) => void;
  updateNodePosition: (id: string, position: { x: number; y: number }) => void;
  deleteNode: (id: string) => void;
  addPipeline: (pipeline: Omit<Pipeline, 'id'> & { id?: string }) => Pipeline | null;
  updatePipeline: (id: string, updates: Partial<Pipeline>) => void;
  deletePipeline: (id: string) => void;
  setPipelineStatus: (
    id: string,
    status: PipelineStatus,
    notes?: string
  ) => void;
  applyScenario: (scenarioId: string) => void;
  runFailureSimulation: () => {
    pipelineId: string;
    route: PathResult | null;
  } | null;
  resetNetwork: () => void;
  confirmImportedDataset: (dataset: NetworkDataset) => void;
  clearImportedDatasets: () => void;
  exportNetworkJSON: () => string;
  importNetworkJSON: (raw: string) => { ok: boolean; error?: string };
  updateSettings: (updates: Partial<AppSettings>) => void;
  clearActivities: () => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

function cloneInitialDatasets(): Record<string, NetworkDataset> {
  return JSON.parse(JSON.stringify(INITIAL_DATASETS)) as Record<
    string,
    NetworkDataset
  >;
}

function makeActivity(
  log: Omit<ActivityLog, 'id' | 'timestamp'>
): ActivityLog {
  return {
    ...log,
    id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
}

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeDatasetId, setActiveDatasetId] = useState<string>('metro-demo');
  const [datasets, setDatasets] = useState<Record<string, NetworkDataset>>(
    cloneInitialDatasets
  );
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [globalSearch, setGlobalSearch] = useState('');

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedPipelineId, setSelectedPipelineId] = useState<string | null>(
    null
  );
  const [highlightedRoute, setHighlightedRoute] = useState<PathResult | null>(
    null
  );
  const [traversalPreview, setTraversalPreview] = useState<{
    algorithm: 'BFS' | 'DFS';
    order: string[];
    treePipelineIds: string[];
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PersistedState>;
          if (parsed.datasets && Object.keys(parsed.datasets).length > 0) {
            // Ensure every loaded dataset has metadata
            const normalized: Record<string, NetworkDataset> = {};
            for (const [key, ds] of Object.entries(parsed.datasets)) {
              normalized[key] = {
                ...ds,
                metadata: ds.metadata ?? {
                  datasetName: ds.name,
                  dataSource: 'Simulated Demo Data',
                  sourceWebsite:
                    'https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru',
                  importDate: new Date().toISOString().slice(0, 10),
                  geographicalFeatureCount: 0,
                  dataType: 'Simulated demo',
                  verificationStatus: 'Simulated Demo Data',
                  operationalDataNote:
                    'Simulated demonstration data; not official BWSSB telemetry.',
                },
              };
            }
            setDatasets(normalized);
            if (parsed.activeDatasetId && normalized[parsed.activeDatasetId]) {
              setActiveDatasetId(parsed.activeDatasetId);
            }
          }
          if (parsed.settings) {
            setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
          }
        }
      } catch {
        // Ignore corrupt localStorage
      } finally {
        setIsHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      const payload: PersistedState = {
        activeDatasetId,
        datasets,
        settings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [activeDatasetId, datasets, settings, isHydrated]);

  const currentDataset = useMemo(() => {
    return datasets[activeDatasetId] ?? Object.values(datasets)[0];
  }, [datasets, activeDatasetId]);

  const nodes = currentDataset.nodes;
  const pipelines = currentDataset.pipelines;
  const activities = currentDataset.activities;

  const analysis = useMemo(
    () =>
      analyzeNetwork(
        nodes,
        pipelines,
        currentDataset.metadata.geographicalFeatureCount
      ),
    [nodes, pipelines, currentDataset.metadata.geographicalFeatureCount]
  );

  const mutateCurrentDataset = useCallback(
    (updater: (prev: NetworkDataset) => NetworkDataset) => {
      setDatasets((prev) => {
        const target = prev[activeDatasetId] ?? Object.values(prev)[0];
        if (!target) return prev;
        const next = updater(target);
        return {
          ...prev,
          [target.id]: {
            ...next,
            lastUpdated: new Date().toISOString(),
          },
        };
      });
    },
    [activeDatasetId]
  );

  const switchDataset = useCallback((datasetId: string) => {
    setActiveDatasetId(datasetId);
    setSelectedNodeId(null);
    setSelectedPipelineId(null);
    setHighlightedRoute(null);
    setTraversalPreview(null);
    toast.info('Switched active water distribution dataset');
  }, []);

  const addNode = useCallback(
    (type: NodeType, custom?: Partial<WaterNode>): WaterNode => {
      const prefixMap: Record<NodeType, string> = {
        reservoir: 'R',
        treatment: 'T',
        tank: 'K',
        pumping: 'P',
        neighbourhood: 'N',
      };
      const defaultNameMap: Record<NodeType, string> = {
        reservoir: 'Reservoir Node',
        treatment: 'Treatment Facility',
        tank: 'Water Tank',
        pumping: 'Pumping Station',
        neighbourhood: 'Neighbourhood Sector',
      };
      const prefix = prefixMap[type];
      const existingOfType = nodes.filter((n) => n.type === type);
      let index = existingOfType.length + 1;
      while (nodes.some((n) => n.id === `${prefix}${index}`)) {
        index += 1;
      }
      const id = custom?.id ?? `${prefix}${index}`;

      const colX: Record<NodeType, number> = {
        reservoir: 60,
        treatment: 320,
        pumping: 500,
        tank: 690,
        neighbourhood: 990,
      };

      const newNode: WaterNode = {
        id,
        name: custom?.name ?? `${defaultNameMap[type]} ${index}`,
        type,
        status: custom?.status ?? 'operational',
        position: custom?.position ?? {
          x: colX[type] + ((index % 3) - 1) * 35,
          y: 90 + ((existingOfType.length * 115) % 440),
        },
        zone: custom?.zone ?? `Zone ${index}`,
        capacityMLD:
          type === 'neighbourhood' ? undefined : (custom?.capacityMLD ?? null),
        population:
          type === 'neighbourhood' ? (custom?.population ?? null) : undefined,
        demandMLD:
          type === 'neighbourhood' ? (custom?.demandMLD ?? null) : undefined,
        dataSource: 'User-created in Simulator',
        verificationStatus: currentDataset.metadata.isImported
          ? 'Geospatial reference + simulated ops'
          : 'Simulated Demo Data',
        notes: custom?.notes ?? 'Added manually in Network Simulator.',
      };

      mutateCurrentDataset((ds) => ({
        ...ds,
        nodes: [...ds.nodes, newNode],
        activities: [
          makeActivity({
            type: 'update',
            title: `Added ${newNode.name} (${newNode.id})`,
            description: `New ${newNode.type} node registered in ${newNode.zone}.`,
            severity: 'info',
            relatedId: newNode.id,
          }),
          ...ds.activities,
        ].slice(0, 60),
      }));

      setSelectedNodeId(newNode.id);
      setSelectedPipelineId(null);
      toast.success(`Added ${newNode.name} (${newNode.id})`);
      return newNode;
    },
    [nodes, mutateCurrentDataset, currentDataset.metadata.isImported]
  );

  const updateNode = useCallback(
    (id: string, updates: Partial<WaterNode>) => {
      mutateCurrentDataset((ds) => ({
        ...ds,
        nodes: ds.nodes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
      }));
      toast.success(`Updated node ${id}`);
    },
    [mutateCurrentDataset]
  );

  const updateNodePosition = useCallback(
    (id: string, position: { x: number; y: number }) => {
      mutateCurrentDataset((ds) => ({
        ...ds,
        nodes: ds.nodes.map((n) => (n.id === id ? { ...n, position } : n)),
      }));
    },
    [mutateCurrentDataset]
  );

  const deleteNode = useCallback(
    (id: string) => {
      const target = nodes.find((n) => n.id === id);
      if (!target) return;

      mutateCurrentDataset((ds) => ({
        ...ds,
        nodes: ds.nodes.filter((n) => n.id !== id),
        pipelines: ds.pipelines.filter(
          (p) => p.source !== id && p.target !== id
        ),
        activities: [
          makeActivity({
            type: 'update',
            title: `Removed node ${target.name}`,
            description: `Node ${id} and its incident pipelines were removed.`,
            severity: 'warning',
            relatedId: id,
          }),
          ...ds.activities,
        ].slice(0, 60),
      }));

      if (selectedNodeId === id) setSelectedNodeId(null);
      setHighlightedRoute(null);
      toast.warning(`Deleted ${target.name} (${id})`);
    },
    [nodes, mutateCurrentDataset, selectedNodeId]
  );

  const addPipeline = useCallback(
    (input: Omit<Pipeline, 'id'> & { id?: string }): Pipeline | null => {
      if (input.source === input.target) {
        toast.error('Cannot connect a node to itself.');
        return null;
      }

      const duplicate = pipelines.find(
        (p) =>
          (p.source === input.source && p.target === input.target) ||
          (p.source === input.target && p.target === input.source)
      );
      if (duplicate) {
        toast.error(
          `Pipeline ${duplicate.id} already connects ${input.source} and ${input.target}.`
        );
        return null;
      }

      let idx = 101 + pipelines.length;
      while (pipelines.some((p) => p.id === `PL-${idx}`)) {
        idx += 1;
      }

      const newPipeline: Pipeline = {
        ...input,
        id: input.id ?? `PL-${idx}`,
        dataSource: input.dataSource ?? 'User-created connection',
      };

      mutateCurrentDataset((ds) => ({
        ...ds,
        pipelines: [...ds.pipelines, newPipeline],
        activities: [
          makeActivity({
            type: 'update',
            title: `Connected pipeline ${newPipeline.id}`,
            description: `Linked ${newPipeline.source} ↔ ${newPipeline.target} (${newPipeline.length} km).`,
            severity: 'success',
            relatedId: newPipeline.id,
          }),
          ...ds.activities,
        ].slice(0, 60),
      }));

      setSelectedPipelineId(newPipeline.id);
      setSelectedNodeId(null);
      toast.success(`Added pipeline ${newPipeline.id}`);
      return newPipeline;
    },
    [pipelines, mutateCurrentDataset]
  );

  const updatePipeline = useCallback(
    (id: string, updates: Partial<Pipeline>) => {
      mutateCurrentDataset((ds) => ({
        ...ds,
        pipelines: ds.pipelines.map((p) =>
          p.id === id ? { ...p, ...updates } : p
        ),
      }));
      toast.success(`Updated pipeline ${id}`);
    },
    [mutateCurrentDataset]
  );

  const deletePipeline = useCallback(
    (id: string) => {
      mutateCurrentDataset((ds) => ({
        ...ds,
        pipelines: ds.pipelines.filter((p) => p.id !== id),
        activities: [
          makeActivity({
            type: 'update',
            title: `Removed pipeline ${id}`,
            description: `Pipeline ${id} removed from active topology.`,
            severity: 'warning',
            relatedId: id,
          }),
          ...ds.activities,
        ].slice(0, 60),
      }));

      if (selectedPipelineId === id) setSelectedPipelineId(null);
      setHighlightedRoute(null);
      toast.warning(`Deleted pipeline ${id}`);
    },
    [mutateCurrentDataset, selectedPipelineId]
  );

  const setPipelineStatus = useCallback(
    (id: string, status: PipelineStatus, notes?: string) => {
      const targetPipe = pipelines.find((p) => p.id === id);
      if (!targetPipe) return;

      const updatedPipelines = pipelines.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              lastMaintenance:
                status === 'active'
                  ? new Date().toISOString().slice(0, 10)
                  : p.lastMaintenance,
              maintenanceNotes: notes ?? p.maintenanceNotes,
            }
          : p
      );

      const nextAnalysis = analyzeNetwork(
        nodes,
        updatedPipelines,
        currentDataset.metadata.geographicalFeatureCount
      );

      const reroutedArea = nextAnalysis.neighbourhoods.find(
        (n) => n.status === 'rerouted' && n.blockingPipelines.includes(id)
      );
      const disconnectedAreas = nextAnalysis.neighbourhoods.filter(
        (n) => !n.connected
      );

      let activityTitle = '';
      let activityDesc = '';
      let severity: ActivityLog['severity'] = 'info';

      if (status === 'active') {
        activityTitle = `Restored pipeline ${id}`;
        activityDesc = `${id} (${targetPipe.source} ↔ ${targetPipe.target}) restored to active graph routing.`;
        severity = 'success';
      } else {
        const label =
          status === 'blocked'
            ? 'Blocked'
            : status === 'leaking'
              ? 'Leak Simulated'
              : 'Maintenance Shutdown';
        activityTitle = `${label}: ${id}`;
        activityDesc =
          disconnectedAreas.length > 0
            ? `${disconnectedAreas.length} neighbourhood(s) isolated (${disconnectedAreas.map((a) => a.node.name).join(', ')}).`
            : reroutedArea
              ? `Alternative route via ${reroutedArea.activeRoute.pipelineIds.join(' → ')} (${reroutedArea.activeRoute.totalDistance} km).`
              : `Pipeline ${id} excluded from simplified graph routing.`;
        severity = status === 'blocked' ? 'critical' : 'warning';
      }

      mutateCurrentDataset((ds) => ({
        ...ds,
        pipelines: updatedPipelines,
        activities: [
          makeActivity({
            type: status === 'active' ? 'restoration' : 'disruption',
            title: activityTitle,
            description: activityDesc,
            severity,
            relatedId: id,
          }),
          ...ds.activities,
        ].slice(0, 60),
      }));

      if (status === 'active') {
        setHighlightedRoute(null);
        toast.success(`Pipeline ${id} restored`, {
          description: `Network connectivity at ${nextAnalysis.kpis.connectivityPercentage}%`,
        });
      } else {
        if (settings.autoRerouteOnFailure && reroutedArea) {
          setHighlightedRoute(reroutedArea.activeRoute);
        } else if (disconnectedAreas.length > 0) {
          setHighlightedRoute(null);
        }

        if (disconnectedAreas.length > 0) {
          toast.error(`${activityTitle} — Service Disruption`, {
            description: activityDesc,
          });
        } else if (reroutedArea) {
          toast.warning(`${activityTitle} — Alternative Route Active`, {
            description: activityDesc,
          });
        } else {
          toast.warning(activityTitle, { description: activityDesc });
        }
      }
    },
    [
      pipelines,
      nodes,
      currentDataset.metadata.geographicalFeatureCount,
      mutateCurrentDataset,
      settings.autoRerouteOnFailure,
    ]
  );

  const applyScenario = useCallback(
    (scenarioId: string) => {
      const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
      if (!scenario) return;

      const updatedPipelines = pipelines.map((p) => ({
        ...p,
        status: scenario.pipelineStatuses[p.id] ?? ('active' as PipelineStatus),
      }));

      const nextAnalysis = analyzeNetwork(
        nodes,
        updatedPipelines,
        currentDataset.metadata.geographicalFeatureCount
      );
      let nextHighlight: PathResult | null = null;
      if (scenario.focusNeighbourhoodId && nextAnalysis.reservoirId) {
        const candidate = findShortestPath(
          nodes,
          updatedPipelines,
          nextAnalysis.reservoirId,
          scenario.focusNeighbourhoodId
        );
        if (candidate.reachable) {
          nextHighlight = candidate;
        }
      }

      mutateCurrentDataset((ds) => ({
        ...ds,
        pipelines: updatedPipelines,
        activities: [
          makeActivity({
            type: 'simulation',
            title: `Scenario loaded: ${scenario.name}`,
            description: scenario.description,
            severity:
              Object.keys(scenario.pipelineStatuses).length === 0
                ? 'success'
                : 'warning',
          }),
          ...ds.activities,
        ].slice(0, 60),
      }));

      setSelectedPipelineId(scenario.focusPipelineId ?? null);
      setSelectedNodeId(null);
      setHighlightedRoute(nextHighlight);
      toast.info(`Loaded scenario: ${scenario.name}`, {
        description: scenario.description,
      });
    },
    [
      pipelines,
      nodes,
      currentDataset.metadata.geographicalFeatureCount,
      mutateCurrentDataset,
    ]
  );

  const runFailureSimulation = useCallback(() => {
    const preferredOrder = ['PL-113', 'PL-110', 'PL-106', 'PL-116', 'PL-108'];
    const targetId =
      preferredOrder.find((pid) =>
        pipelines.some((p) => p.id === pid && p.status === 'active')
      ) ?? pipelines.find((p) => p.status === 'active')?.id;

    if (!targetId) {
      toast.info('No active pipelines available to simulate failure.');
      return null;
    }

    const updatedPipelines = pipelines.map((p) =>
      p.id === targetId ? { ...p, status: 'blocked' as PipelineStatus } : p
    );

    const nextAnalysis = analyzeNetwork(
      nodes,
      updatedPipelines,
      currentDataset.metadata.geographicalFeatureCount
    );
    const rerouted = nextAnalysis.neighbourhoods.find(
      (n) => n.status === 'rerouted' && n.blockingPipelines.includes(targetId)
    );
    const disconnected = nextAnalysis.neighbourhoods.filter((n) => !n.connected);
    const route = rerouted?.activeRoute ?? null;

    mutateCurrentDataset((ds) => ({
      ...ds,
      pipelines: updatedPipelines,
      activities: [
        makeActivity({
          type: 'simulation',
          title: `Failure Simulation: ${targetId} Blocked`,
          description: route
            ? `Automated Dijkstra reroute activated for ${rerouted?.node.name}: ${route.nodeIds.join(' → ')} (${route.totalDistance} km).`
            : `${disconnected.length} neighbourhood(s) impacted.`,
          severity: disconnected.length > 0 ? 'critical' : 'warning',
          relatedId: targetId,
        }),
        ...ds.activities,
      ].slice(0, 60),
    }));

    setSelectedPipelineId(targetId);
    setSelectedNodeId(null);
    setHighlightedRoute(route);

    toast.warning(`Failure Simulation: ${targetId} Blocked`, {
      description: route
        ? `Bypass route active via ${route.pipelineIds.join(' → ')} (${route.totalDistance} km)`
        : `${disconnected.length} neighbourhood(s) disconnected from reservoir`,
    });

    return { pipelineId: targetId, route };
  }, [
    pipelines,
    nodes,
    currentDataset.metadata.geographicalFeatureCount,
    mutateCurrentDataset,
  ]);

  const resetNetwork = useCallback(() => {
    const fresh = cloneInitialDatasets();
    const seedTarget = fresh[activeDatasetId];
    if (seedTarget) {
      setDatasets((prev) => ({
        ...prev,
        [activeDatasetId]: seedTarget,
      }));
    } else {
      setDatasets((prev) => ({
        ...prev,
        'metro-demo': fresh['metro-demo'],
      }));
      setActiveDatasetId('metro-demo');
    }
    setSelectedNodeId(null);
    setSelectedPipelineId(null);
    setHighlightedRoute(null);
    setTraversalPreview(null);
    toast.success('Reset to demo dataset baseline');
  }, [activeDatasetId]);

  const confirmImportedDataset = useCallback((dataset: NetworkDataset) => {
    setDatasets((prev) => ({
      ...prev,
      [dataset.id]: dataset,
    }));
    setActiveDatasetId(dataset.id);
    setSelectedNodeId(null);
    setSelectedPipelineId(null);
    setHighlightedRoute(null);
    setTraversalPreview(null);
    toast.success(`Imported "${dataset.name}"`, {
      description: `${dataset.nodes.length} nodes and ${dataset.pipelines.length} pipelines loaded.`,
    });
  }, []);

  const clearImportedDatasets = useCallback(() => {
    const fresh = cloneInitialDatasets();
    setDatasets((prev) => {
      const kept: Record<string, NetworkDataset> = {};
      for (const [id, ds] of Object.entries(prev)) {
        if (!ds.metadata?.isImported) {
          kept[id] = ds;
        }
      }
      if (Object.keys(kept).length === 0) {
        return fresh;
      }
      return kept;
    });
    setActiveDatasetId('metro-demo');
    setSelectedNodeId(null);
    setSelectedPipelineId(null);
    setHighlightedRoute(null);
    setTraversalPreview(null);
    toast.info('Cleared all imported datasets and switched to demo grid');
  }, []);

  const exportNetworkJSON = useCallback(() => {
    return JSON.stringify(currentDataset, null, 2);
  }, [currentDataset]);

  const importNetworkJSON = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(raw) as Partial<NetworkDataset>;
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.pipelines)) {
          return {
            ok: false,
            error:
              'Invalid JSON structure: expected "nodes" and "pipelines" arrays.',
          };
        }
        const validNodes = parsed.nodes.every(
          (n) => n.id && n.name && n.type && n.position
        );
        const validPipes = parsed.pipelines.every(
          (p) => p.id && p.source && p.target && typeof p.length === 'number'
        );
        if (!validNodes || !validPipes) {
          return {
            ok: false,
            error:
              'Nodes or pipelines are missing required fields (id, name/source/target, position/length).',
          };
        }

        const importedId = parsed.id || `imported-${Date.now()}`;
        const dataset: NetworkDataset = {
          id: importedId,
          name: parsed.name || 'Imported Water Network',
          region: parsed.region || 'Imported Geospatial Grid',
          nodes: parsed.nodes,
          pipelines: parsed.pipelines,
          activities: Array.isArray(parsed.activities)
            ? parsed.activities
            : [
                makeActivity({
                  type: 'import',
                  title: 'Network JSON imported',
                  description: `Loaded ${parsed.nodes.length} nodes and ${parsed.pipelines.length} pipelines.`,
                  severity: 'success',
                }),
              ],
          lastUpdated: new Date().toISOString(),
          metadata: parsed.metadata ?? {
            datasetName: parsed.name || 'Imported Water Network',
            dataSource: 'User-Supplied JSON',
            sourceWebsite:
              'https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru',
            importDate: new Date().toISOString().slice(0, 10),
            geographicalFeatureCount:
              parsed.nodes.filter((n) => Boolean(n.coordinates)).length +
              parsed.pipelines.filter((p) => Boolean(p.coordinates?.length))
                .length,
            dataType: 'Mixed / User imported',
            verificationStatus: 'User-imported (Unverified)',
            operationalDataNote: 'Imported JSON network configuration.',
            isImported: true,
          },
        };

        confirmImportedDataset(dataset);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to parse JSON.',
        };
      }
    },
    [confirmImportedDataset]
  );

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
    toast.success('Settings saved');
  }, []);

  const clearActivities = useCallback(() => {
    mutateCurrentDataset((ds) => ({
      ...ds,
      activities: [],
    }));
    toast.info('Activity log cleared');
  }, [mutateCurrentDataset]);

  const value: NetworkContextValue = {
    isHydrated,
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
    selectedNodeId,
    setSelectedNodeId,
    selectedPipelineId,
    setSelectedPipelineId,
    highlightedRoute,
    setHighlightedRoute,
    traversalPreview,
    setTraversalPreview,
    switchDataset,
    addNode,
    updateNode,
    updateNodePosition,
    deleteNode,
    addPipeline,
    updatePipeline,
    deletePipeline,
    setPipelineStatus,
    applyScenario,
    runFailureSimulation,
    resetNetwork,
    confirmImportedDataset,
    clearImportedDatasets,
    exportNetworkJSON,
    importNetworkJSON,
    updateSettings,
    clearActivities,
  };

  return (
    <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
  );
}

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) {
    throw new Error('useNetwork must be used inside NetworkProvider');
  }
  return ctx;
}
