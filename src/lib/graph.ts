import type {
  NetworkAnalysis,
  NetworkKPIs,
  NeighbourhoodAnalysis,
  PathResult,
  Pipeline,
  RouteStep,
  TraversalResult,
  WaterNode,
} from '@/types/network';

export interface AdjacencyEdge {
  to: string;
  pipelineId: string;
  length: number;
  capacity: number | null;
  status: Pipeline['status'];
}

export type AdjacencyList = Map<string, AdjacencyEdge[]>;

export function isNodeOperational(node: WaterNode): boolean {
  return node.status !== 'offline';
}

export function isPipelineTraversable(pipeline: Pipeline): boolean {
  return pipeline.status === 'active';
}

export function buildAdjacencyList(
  nodes: WaterNode[],
  pipelines: Pipeline[],
  options: { ignoreDisruptions?: boolean } = {}
): AdjacencyList {
  const { ignoreDisruptions = false } = options;
  const nodeMap = new Map<string, WaterNode>();
  const adjacency: AdjacencyList = new Map();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
    adjacency.set(node.id, []);
  }

  for (const pipeline of pipelines) {
    const src = nodeMap.get(pipeline.source);
    const dst = nodeMap.get(pipeline.target);
    if (!src || !dst) continue;

    if (!ignoreDisruptions) {
      if (!isNodeOperational(src) || !isNodeOperational(dst)) continue;
      if (!isPipelineTraversable(pipeline)) continue;
    }

    adjacency.get(pipeline.source)?.push({
      to: pipeline.target,
      pipelineId: pipeline.id,
      length: pipeline.length,
      capacity: pipeline.capacity ?? null,
      status: pipeline.status,
    });

    adjacency.get(pipeline.target)?.push({
      to: pipeline.source,
      pipelineId: pipeline.id,
      length: pipeline.length,
      capacity: pipeline.capacity ?? null,
      status: pipeline.status,
    });
  }

  for (const edges of adjacency.values()) {
    edges.sort((a, b) => a.length - b.length || a.to.localeCompare(b.to));
  }

  return adjacency;
}

export function findPrimaryReservoir(nodes: WaterNode[]): WaterNode | null {
  const operationalReservoir = nodes.find(
    (n) => n.type === 'reservoir' && isNodeOperational(n)
  );
  if (operationalReservoir) return operationalReservoir;
  return nodes.find((n) => n.type === 'reservoir') ?? null;
}

export function runBFS(
  nodes: WaterNode[],
  pipelines: Pipeline[],
  startNodeId?: string,
  options: { ignoreDisruptions?: boolean } = {}
): TraversalResult {
  const reservoir = startNodeId
    ? nodes.find((n) => n.id === startNodeId) ?? null
    : findPrimaryReservoir(nodes);

  if (!reservoir) {
    return {
      algorithm: 'BFS',
      startNodeId: '',
      visitedNodeIds: [],
      traversalOrder: [],
      treePipelineIds: [],
      unreachableNodeIds: nodes.map((n) => n.id),
      hopDistances: {},
    };
  }

  const adjacency = buildAdjacencyList(nodes, pipelines, options);
  const visited = new Set<string>();
  const traversalOrder: string[] = [];
  const treePipelineIds: string[] = [];
  const hopDistances: Record<string, number> = {};

  if (options.ignoreDisruptions || isNodeOperational(reservoir)) {
    const queue: string[] = [reservoir.id];
    visited.add(reservoir.id);
    hopDistances[reservoir.id] = 0;

    while (queue.length > 0) {
      const current = queue.shift()!;
      traversalOrder.push(current);

      const neighbors = adjacency.get(current) ?? [];
      for (const edge of neighbors) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          hopDistances[edge.to] = hopDistances[current] + 1;
          treePipelineIds.push(edge.pipelineId);
          queue.push(edge.to);
        }
      }
    }
  }

  const unreachableNodeIds = nodes
    .filter((n) => !visited.has(n.id))
    .map((n) => n.id);

  return {
    algorithm: 'BFS',
    startNodeId: reservoir.id,
    visitedNodeIds: Array.from(visited),
    traversalOrder,
    treePipelineIds,
    unreachableNodeIds,
    hopDistances,
  };
}

export function runDFS(
  nodes: WaterNode[],
  pipelines: Pipeline[],
  startNodeId?: string,
  options: { ignoreDisruptions?: boolean } = {}
): TraversalResult {
  const reservoir = startNodeId
    ? nodes.find((n) => n.id === startNodeId) ?? null
    : findPrimaryReservoir(nodes);

  if (!reservoir) {
    return {
      algorithm: 'DFS',
      startNodeId: '',
      visitedNodeIds: [],
      traversalOrder: [],
      treePipelineIds: [],
      unreachableNodeIds: nodes.map((n) => n.id),
      hopDistances: {},
    };
  }

  const adjacency = buildAdjacencyList(nodes, pipelines, options);
  const visited = new Set<string>();
  const traversalOrder: string[] = [];
  const treePipelineIds: string[] = [];
  const hopDistances: Record<string, number> = {};

  function dfs(nodeId: string, depth: number) {
    visited.add(nodeId);
    traversalOrder.push(nodeId);
    hopDistances[nodeId] = depth;

    const neighbors = adjacency.get(nodeId) ?? [];
    for (const edge of neighbors) {
      if (!visited.has(edge.to)) {
        treePipelineIds.push(edge.pipelineId);
        dfs(edge.to, depth + 1);
      }
    }
  }

  if (options.ignoreDisruptions || isNodeOperational(reservoir)) {
    dfs(reservoir.id, 0);
  }

  const unreachableNodeIds = nodes
    .filter((n) => !visited.has(n.id))
    .map((n) => n.id);

  return {
    algorithm: 'DFS',
    startNodeId: reservoir.id,
    visitedNodeIds: Array.from(visited),
    traversalOrder,
    treePipelineIds,
    unreachableNodeIds,
    hopDistances,
  };
}

export function findShortestPath(
  nodes: WaterNode[],
  pipelines: Pipeline[],
  sourceId: string,
  targetId: string,
  options: { ignoreDisruptions?: boolean; excludePipelineIds?: Set<string> } = {}
): PathResult {
  const emptyResult: PathResult = {
    reachable: false,
    sourceId,
    targetId,
    nodeIds: [],
    pipelineIds: [],
    totalDistance: 0,
    segmentCount: 0,
    bottleneckCapacity: null,
    steps: [],
  };

  if (!sourceId || !targetId) return emptyResult;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const srcNode = nodeMap.get(sourceId);
  const dstNode = nodeMap.get(targetId);
  if (!srcNode || !dstNode) return emptyResult;

  if (
    !options.ignoreDisruptions &&
    (!isNodeOperational(srcNode) || !isNodeOperational(dstNode))
  ) {
    return emptyResult;
  }

  if (sourceId === targetId) {
    return {
      reachable: true,
      sourceId,
      targetId,
      nodeIds: [sourceId],
      pipelineIds: [],
      totalDistance: 0,
      segmentCount: 0,
      bottleneckCapacity: srcNode.capacityMLD ?? null,
      steps: [],
    };
  }

  const adjacency = buildAdjacencyList(nodes, pipelines, {
    ignoreDisruptions: options.ignoreDisruptions,
  });

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: AdjacencyEdge }>();
  const settled = new Set<string>();

  for (const node of nodes) {
    dist.set(node.id, Infinity);
  }
  dist.set(sourceId, 0);

  while (settled.size < nodes.length) {
    let currentId: string | null = null;
    let minDist = Infinity;

    for (const [id, d] of dist.entries()) {
      if (!settled.has(id) && d < minDist) {
        minDist = d;
        currentId = id;
      }
    }

    if (currentId === null || minDist === Infinity) break;
    if (currentId === targetId) break;

    settled.add(currentId);

    const neighbors = adjacency.get(currentId) ?? [];
    for (const edge of neighbors) {
      if (settled.has(edge.to)) continue;
      if (options.excludePipelineIds?.has(edge.pipelineId)) continue;

      const candidate = minDist + edge.length;
      if (candidate < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, candidate);
        prev.set(edge.to, { nodeId: currentId, edge });
      }
    }
  }

  const finalDistance = dist.get(targetId) ?? Infinity;
  if (finalDistance === Infinity) {
    return emptyResult;
  }

  const nodeIds: string[] = [];
  const pipelineIds: string[] = [];
  const steps: RouteStep[] = [];
  let minKnownCap = Infinity;
  let hasUnknownCap = false;

  let cursor: string | undefined = targetId;
  while (cursor) {
    nodeIds.unshift(cursor);
    const parent = prev.get(cursor);
    if (!parent) break;

    pipelineIds.unshift(parent.edge.pipelineId);
    if (parent.edge.capacity === null) {
      hasUnknownCap = true;
    } else {
      minKnownCap = Math.min(minKnownCap, parent.edge.capacity);
    }

    steps.unshift({
      fromId: parent.nodeId,
      fromName: nodeMap.get(parent.nodeId)?.name ?? parent.nodeId,
      toId: cursor,
      toName: nodeMap.get(cursor)?.name ?? cursor,
      pipelineId: parent.edge.pipelineId,
      length: parent.edge.length,
      capacity: parent.edge.capacity,
    });

    cursor = parent.nodeId;
  }

  return {
    reachable: true,
    sourceId,
    targetId,
    nodeIds,
    pipelineIds,
    totalDistance: Number(finalDistance.toFixed(2)),
    segmentCount: pipelineIds.length,
    bottleneckCapacity:
      hasUnknownCap || minKnownCap === Infinity ? null : minKnownCap,
    steps,
  };
}

export function analyzeNetwork(
  nodes: WaterNode[],
  pipelines: Pipeline[],
  geographicalFeatureCount?: number
): NetworkAnalysis {
  const reservoir = findPrimaryReservoir(nodes);
  const reservoirId = reservoir?.id ?? null;

  const bfs = runBFS(nodes, pipelines, reservoirId ?? undefined);
  const dfs = runDFS(nodes, pipelines, reservoirId ?? undefined);

  const reachableSet = new Set(bfs.visitedNodeIds);
  const pipelineMap = new Map(pipelines.map((p) => [p.id, p]));

  const neighbourhoodNodes = nodes.filter((n) => n.type === 'neighbourhood');
  const affectedNodeIds = new Set<string>();

  let routingDataWarning: string | null = null;
  if (nodes.length === 0 || pipelines.length === 0) {
    routingDataWarning =
      'Insufficient topology data: add or import nodes and pipelines to enable graph routing.';
  } else if (!reservoirId) {
    routingDataWarning =
      'No Central Reservoir source node found in this dataset. Add a Reservoir or change a station type in the Simulator Inspector to compute reachability and shortest routes.';
  } else if (neighbourhoodNodes.length === 0) {
    routingDataWarning =
      'No Residential Neighbourhood nodes designated yet. Add or convert endpoint nodes to Neighbourhoods to detect affected areas and compute delivery routes.';
  }

  const hasSufficientRoutingData = Boolean(
    reservoirId && neighbourhoodNodes.length > 0 && pipelines.length > 0
  );

  const neighbourhoods: NeighbourhoodAnalysis[] = neighbourhoodNodes.map(
    (node) => {
      const normalRoute = reservoirId
        ? findShortestPath(nodes, pipelines, reservoirId, node.id, {
            ignoreDisruptions: true,
          })
        : {
            reachable: false,
            sourceId: '',
            targetId: node.id,
            nodeIds: [],
            pipelineIds: [],
            totalDistance: 0,
            segmentCount: 0,
            bottleneckCapacity: null,
            steps: [],
          };

      const activeRoute = reservoirId
        ? findShortestPath(nodes, pipelines, reservoirId, node.id, {
            ignoreDisruptions: false,
          })
        : normalRoute;

      const connected = reachableSet.has(node.id) && activeRoute.reachable;

      const disruptedOnNormal = normalRoute.pipelineIds.filter((pid) => {
        const pipe = pipelineMap.get(pid);
        return pipe && !isPipelineTraversable(pipe);
      });

      const isRerouted = connected && disruptedOnNormal.length > 0;

      let hasBackupPath = false;
      if (reservoirId && activeRoute.pipelineIds.length > 0) {
        for (const pid of activeRoute.pipelineIds) {
          const backup = findShortestPath(
            nodes,
            pipelines,
            reservoirId,
            node.id,
            {
              excludePipelineIds: new Set([pid]),
            }
          );
          if (backup.reachable) {
            hasBackupPath = true;
            break;
          }
        }
      }

      if (!connected && reservoirId) {
        affectedNodeIds.add(node.id);
      }

      let status: NeighbourhoodAnalysis['status'] = 'connected';
      if (!connected) status = 'disconnected';
      else if (isRerouted) status = 'rerouted';

      let disruptionReason: string | null = null;
      if (!reservoirId) {
        disruptionReason = 'No Reservoir source node configured in dataset';
      } else if (!connected) {
        if (!isNodeOperational(node)) {
          disruptionReason = `${node.name} station marked offline`;
        } else if (disruptedOnNormal.length > 0) {
          const reasons = disruptedOnNormal.map((pid) => {
            const p = pipelineMap.get(pid);
            return `${pid} (${p?.status ?? 'disrupted'})`;
          });
          disruptionReason = `Primary feed interrupted at ${reasons.join(', ')}`;
        } else {
          const allDisrupted = pipelines.filter((p) => !isPipelineTraversable(p));
          disruptionReason =
            allDisrupted.length > 0
              ? `Upstream isolation due to ${allDisrupted.map((p) => p.id).join(', ')}`
              : 'No connected pipeline path to Central Reservoir';
        }
      } else if (isRerouted) {
        disruptionReason = `Bypassing ${disruptedOnNormal.join(', ')} via alternative route`;
      }

      const pop = node.population ?? 0;
      let severity: NeighbourhoodAnalysis['severity'] = 'none';
      if (!connected) {
        severity = pop >= 15000 ? 'critical' : pop >= 10000 ? 'high' : 'medium';
      } else if (isRerouted) {
        severity = 'low';
      }

      return {
        node,
        connected,
        status,
        normalRoute,
        activeRoute,
        alternativeAvailable: isRerouted || (!connected ? false : hasBackupPath),
        disruptionReason,
        blockingPipelines: disruptedOnNormal,
        severity,
      };
    }
  );

  if (reservoirId) {
    for (const uid of bfs.unreachableNodeIds) {
      affectedNodeIds.add(uid);
    }
  }

  const activePipelines = pipelines.filter((p) => p.status === 'active').length;
  const damagedPipelines = pipelines.filter(
    (p) => p.status === 'blocked' || p.status === 'leaking'
  ).length;
  const maintenancePipelines = pipelines.filter(
    (p) => p.status === 'maintenance'
  ).length;
  const disruptedPipelines = damagedPipelines + maintenancePipelines;
  const failedPipelines = disruptedPipelines;
  const pipelinesWithUnknownCapacity = pipelines.filter(
    (p) => p.capacity === null || p.capacity === undefined
  ).length;

  const connectedNeighbourhoods = neighbourhoods.filter((n) => n.connected).length;
  const affectedNeighbourhoods = neighbourhoods.filter((n) => !n.connected).length;
  const reroutedNeighbourhoods = neighbourhoods.filter(
    (n) => n.status === 'rerouted'
  ).length;

  const connectivityPercentage =
    nodes.length > 0 && reservoirId
      ? Number(((bfs.visitedNodeIds.length / nodes.length) * 100).toFixed(1))
      : 0;

  const alternativeRoutesAvailable = neighbourhoods.filter(
    (n) => n.alternativeAvailable
  ).length;

  const activeWithCap = pipelines.filter(
    (p) => p.status === 'active' && typeof p.capacity === 'number'
  );
  const totalFlowCapacityMLD =
    activeWithCap.length > 0
      ? activeWithCap.reduce((sum, p) => sum + (p.capacity ?? 0), 0)
      : null;

  const populationServed = neighbourhoods
    .filter((n) => n.connected)
    .reduce((sum, n) => sum + (n.node.population ?? 0), 0);

  const populationAffected = neighbourhoods
    .filter((n) => !n.connected)
    .reduce((sum, n) => sum + (n.node.population ?? 0), 0);

  const pipelineHealthRatio =
    pipelines.length > 0 ? activePipelines / pipelines.length : 1;
  const neighbourhoodReachRatio =
    neighbourhoodNodes.length > 0
      ? connectedNeighbourhoods / neighbourhoodNodes.length
      : reservoirId && nodes.length > 0
        ? bfs.visitedNodeIds.length / nodes.length
        : 0;
  const healthScore = Math.round(
    (neighbourhoodReachRatio * 0.65 + pipelineHealthRatio * 0.35) * 100
  );

  const kpis: NetworkKPIs = {
    totalNodes: nodes.length,
    totalPipelines: pipelines.length,
    geographicalFeatures:
      geographicalFeatureCount && geographicalFeatureCount > 0
        ? geographicalFeatureCount
        : nodes.filter((n) => Boolean(n.coordinates)).length +
          pipelines.filter((p) => Boolean(p.coordinates?.length)).length,
    activePipelines,
    failedPipelines,
    damagedPipelines,
    maintenancePipelines,
    disruptedPipelines,
    pipelinesWithUnknownCapacity,
    totalNeighbourhoods: neighbourhoodNodes.length,
    connectedNeighbourhoods,
    affectedNeighbourhoods,
    reroutedNeighbourhoods,
    connectivityPercentage,
    alternativeRoutesAvailable,
    totalFlowCapacityMLD,
    populationServed,
    populationAffected,
    healthScore,
  };

  return {
    reservoirId,
    hasSufficientRoutingData,
    routingDataWarning,
    bfs,
    dfs,
    neighbourhoods,
    affectedNodeIds,
    reachableNodeIds: reachableSet,
    kpis,
  };
}
