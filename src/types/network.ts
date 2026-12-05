export type NodeType =
  | 'reservoir'
  | 'treatment'
  | 'tank'
  | 'pumping'
  | 'neighbourhood';

export type NodeStatus = 'operational' | 'degraded' | 'offline';

export type PipelineStatus = 'active' | 'leaking' | 'blocked' | 'maintenance';

export type DataOriginType =
  | 'Real-world reference'
  | 'Simulated demo'
  | 'Mixed / User imported';

export type VerificationStatus =
  | 'Public geographical reference'
  | 'Simulated Demo Data'
  | 'User-imported (Unverified)'
  | 'Geospatial reference + simulated ops';

export interface GeoCoordinate {
  lat: number;
  lng: number;
}

export interface WaterNode {
  id: string;
  name: string;
  type: NodeType;
  status: NodeStatus;
  position: { x: number; y: number };
  zone: string;
  coordinates?: GeoCoordinate;
  capacityMLD?: number | null;
  population?: number | null;
  demandMLD?: number | null;
  dataSource?: string;
  verificationStatus?: VerificationStatus;
  notes?: string;
}

export interface Pipeline {
  id: string;
  source: string;
  target: string;
  length: number; // km
  capacity: number | null; // MLD; null when unavailable in geographical source
  status: PipelineStatus;
  lastMaintenance: string; // YYYY-MM-DD or 'Not available'
  diameterMm?: number | null;
  coordinates?: GeoCoordinate[]; // LineString geometry when imported from KML/GeoJSON
  dataSource?: string;
  verificationStatus?: VerificationStatus;
  maintenanceNotes?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type:
    | 'disruption'
    | 'restoration'
    | 'route'
    | 'update'
    | 'simulation'
    | 'system'
    | 'import';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  relatedId?: string;
}

export interface DatasetMetadata {
  datasetName: string;
  dataSource: string;
  sourceWebsite: string;
  importDate: string;
  geographicalFeatureCount: number;
  dataType: DataOriginType;
  verificationStatus: VerificationStatus;
  operationalDataNote: string;
  isImported?: boolean;
  snappingToleranceMeters?: number;
}

export interface NetworkDataset {
  id: string;
  name: string;
  region: string;
  nodes: WaterNode[];
  pipelines: Pipeline[];
  activities: ActivityLog[];
  lastUpdated: string;
  metadata: DatasetMetadata;
}

export interface RouteStep {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  pipelineId: string;
  length: number;
  capacity: number | null;
}

export interface PathResult {
  reachable: boolean;
  sourceId: string;
  targetId: string;
  nodeIds: string[];
  pipelineIds: string[];
  totalDistance: number;
  segmentCount: number;
  bottleneckCapacity: number | null;
  steps: RouteStep[];
}

export interface TraversalResult {
  algorithm: 'BFS' | 'DFS';
  startNodeId: string;
  visitedNodeIds: string[];
  traversalOrder: string[];
  treePipelineIds: string[];
  unreachableNodeIds: string[];
  hopDistances: Record<string, number>;
}

export interface NeighbourhoodAnalysis {
  node: WaterNode;
  connected: boolean;
  status: 'connected' | 'rerouted' | 'disconnected';
  normalRoute: PathResult;
  activeRoute: PathResult;
  alternativeAvailable: boolean;
  disruptionReason: string | null;
  blockingPipelines: string[];
  severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

export interface NetworkKPIs {
  totalNodes: number;
  totalPipelines: number;
  geographicalFeatures: number;
  activePipelines: number;
  failedPipelines: number; // leaking + blocked + maintenance
  damagedPipelines: number; // leaking + blocked
  maintenancePipelines: number;
  disruptedPipelines: number; // leaking + blocked + maintenance
  pipelinesWithUnknownCapacity: number;
  totalNeighbourhoods: number;
  connectedNeighbourhoods: number;
  affectedNeighbourhoods: number;
  reroutedNeighbourhoods: number;
  connectivityPercentage: number;
  alternativeRoutesAvailable: number;
  totalFlowCapacityMLD: number | null;
  populationServed: number;
  populationAffected: number;
  healthScore: number;
}

export interface NetworkAnalysis {
  reservoirId: string | null;
  hasSufficientRoutingData: boolean;
  routingDataWarning: string | null;
  bfs: TraversalResult;
  dfs: TraversalResult;
  neighbourhoods: NeighbourhoodAnalysis[];
  affectedNodeIds: Set<string>;
  reachableNodeIds: Set<string>;
  kpis: NetworkKPIs;
}
