import type {
  DataOriginType,
  DatasetMetadata,
  GeoCoordinate,
  NetworkDataset,
  NodeType,
  Pipeline,
  PipelineStatus,
  VerificationStatus,
  WaterNode,
} from '@/types/network';

export type ImportFormat = 'auto' | 'kml' | 'geojson' | 'csv' | 'json';

export interface ImportOptions {
  format?: ImportFormat;
  snappingToleranceMeters: number;
  datasetName?: string;
  dataSource?: string;
  sourceWebsite?: string;
  dataType?: DataOriginType;
}

export interface ImportValidationStats {
  geographicalFeatures: number;
  pointFeatures: number;
  lineFeatures: number;
  nodesCreated: number;
  pipelinesCreated: number;
  snappedMerges: number;
  disconnectedComponents: number;
  missingCapacityCount: number;
  duplicateIdsDetected: number;
  invalidCoordinatesSkipped: number;
}

export interface ImportPreviewResult {
  ok: boolean;
  detectedFormat: Exclude<ImportFormat, 'auto'>;
  errors: string[];
  warnings: string[];
  stats: ImportValidationStats;
  previewDataset: NetworkDataset | null;
}

export function isValidCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

export function haversineMeters(a: GeoCoordinate, b: GeoCoordinate): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function computePolylineLengthKm(coords: GeoCoordinate[]): number {
  if (coords.length < 2) return 0.1;
  let meters = 0;
  for (let i = 1; i < coords.length; i += 1) {
    meters += haversineMeters(coords[i - 1], coords[i]);
  }
  return Math.max(0.05, Number((meters / 1000).toFixed(2)));
}

function inferNodeType(
  rawType?: string,
  name?: string,
  description?: string
): NodeType {
  const text = `${rawType ?? ''} ${name ?? ''} ${description ?? ''}`.toLowerCase();
  if (
    text.includes('reservoir') ||
    text.includes('source') ||
    text.includes('cauvery') ||
    text.includes('intake')
  ) {
    return 'reservoir';
  }
  if (
    text.includes('wtp') ||
    text.includes('treatment') ||
    text.includes('filtration') ||
    text.includes('purification')
  ) {
    return 'treatment';
  }
  if (
    text.includes('pump') ||
    text.includes('booster') ||
    text.includes('pumping')
  ) {
    return 'pumping';
  }
  if (
    text.includes('tank') ||
    text.includes('glr') ||
    text.includes('oht') ||
    text.includes('storage') ||
    text.includes('sump')
  ) {
    return 'tank';
  }
  if (
    text.includes('ward') ||
    text.includes('neighbourhood') ||
    text.includes('neighborhood') ||
    text.includes('sector') ||
    text.includes('zone') ||
    text.includes('dma') ||
    text.includes('residential') ||
    text.includes('layout') ||
    text.includes('nagar')
  ) {
    return 'neighbourhood';
  }
  return 'tank';
}

function normalizePipelineStatus(raw?: string): PipelineStatus {
  const val = (raw ?? '').toLowerCase().trim();
  if (val === 'leaking' || val === 'leak') return 'leaking';
  if (val === 'blocked' || val === 'failed' || val === 'closed') return 'blocked';
  if (val === 'maintenance' || val === 'maint') return 'maintenance';
  return 'active';
}

function parseNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const cleaned = String(value).replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function projectCoordinatesToCanvas(nodes: WaterNode[]): WaterNode[] {
  const geoNodes = nodes.filter((n) => n.coordinates);
  if (geoNodes.length === 0) return nodes;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const n of geoNodes) {
    const { lat, lng } = n.coordinates!;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const latSpan = Math.max(0.001, maxLat - minLat);
  const lngSpan = Math.max(0.001, maxLng - minLng);

  const width = 1080;
  const height = 560;
  const padX = 60;
  const padY = 50;

  return nodes.map((n, index) => {
    if (!n.coordinates) return n;
    const x =
      padX + ((n.coordinates.lng - minLng) / lngSpan) * width;
    // Higher latitude sits higher on screen (smaller Y)
    const y =
      padY + ((maxLat - n.coordinates.lat) / latSpan) * height;
    return {
      ...n,
      position: {
        x: Number.isFinite(x) ? Math.round(x) : 80 + (index % 5) * 220,
        y: Number.isFinite(y) ? Math.round(y) : 80 + Math.floor(index / 5) * 140,
      },
    };
  });
}

function countConnectedComponents(
  nodes: WaterNode[],
  pipelines: Pipeline[]
): number {
  if (nodes.length === 0) return 0;
  const adj = new Map<string, string[]>();
  for (const n of nodes) adj.set(n.id, []);
  for (const p of pipelines) {
    adj.get(p.source)?.push(p.target);
    adj.get(p.target)?.push(p.source);
  }
  const visited = new Set<string>();
  let components = 0;

  for (const n of nodes) {
    if (visited.has(n.id)) continue;
    components += 1;
    const queue = [n.id];
    visited.add(n.id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const next of adj.get(curr) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
  }
  return components;
}

interface RawPointFeature {
  name: string;
  typeHint?: string;
  zone?: string;
  capacityMLD?: number | null;
  population?: number | null;
  coord: GeoCoordinate;
  notes?: string;
}

interface RawLineFeature {
  idHint?: string;
  name: string;
  coords: GeoCoordinate[];
  lengthKm?: number | null;
  capacityMLD?: number | null;
  diameterMm?: number | null;
  status?: PipelineStatus;
  notes?: string;
}

function buildGraphFromGeoFeatures(
  points: RawPointFeature[],
  lines: RawLineFeature[],
  snappingToleranceMeters: number,
  dataSourceLabel: string,
  verificationStatus: VerificationStatus
): {
  nodes: WaterNode[];
  pipelines: Pipeline[];
  snappedMerges: number;
  warnings: string[];
  duplicateIdsDetected: number;
} {
  const nodes: WaterNode[] = [];
  const pipelines: Pipeline[] = [];
  const warnings: string[] = [];
  let snappedMerges = 0;
  let duplicateIdsDetected = 0;

  const findOrCreateNodeAtCoord = (
    coord: GeoCoordinate,
    suggestedName: string,
    typeHint?: string,
    zone?: string,
    capacityMLD?: number | null,
    population?: number | null,
    notes?: string
  ): WaterNode => {
    // Only snap to existing nodes within configured tolerance
    for (const existing of nodes) {
      if (existing.coordinates) {
        const dist = haversineMeters(existing.coordinates, coord);
        if (dist <= snappingToleranceMeters) {
          snappedMerges += 1;
          return existing;
        }
      }
    }

    const type = inferNodeType(typeHint, suggestedName, notes);
    const prefixMap: Record<NodeType, string> = {
      reservoir: 'R',
      treatment: 'T',
      tank: 'K',
      pumping: 'P',
      neighbourhood: 'N',
    };
    const prefix = prefixMap[type];
    let idx = nodes.filter((n) => n.type === type).length + 1;
    while (nodes.some((n) => n.id === `${prefix}${idx}`)) {
      idx += 1;
    }

    const created: WaterNode = {
      id: `${prefix}${idx}`,
      name: suggestedName || `Junction ${prefix}${idx}`,
      type,
      status: 'operational',
      position: { x: 0, y: 0 },
      zone: zone || 'Imported Geospatial Zone',
      coordinates: coord,
      capacityMLD: type === 'neighbourhood' ? undefined : (capacityMLD ?? null),
      population: type === 'neighbourhood' ? (population ?? null) : undefined,
      dataSource: dataSourceLabel,
      verificationStatus,
      notes: notes || 'Extracted from imported geographical endpoints.',
    };
    nodes.push(created);
    return created;
  };

  // 1. Register explicit Point features first (confirmed stations/junctions)
  for (const pt of points) {
    findOrCreateNodeAtCoord(
      pt.coord,
      pt.name,
      pt.typeHint,
      pt.zone,
      pt.capacityMLD,
      pt.population,
      pt.notes
    );
  }

  // 2. Convert LineString geometries using ONLY endpoints (never false mid-span crossings)
  const seenPipeKeys = new Set<string>();
  lines.forEach((line, index) => {
    if (line.coords.length < 2) return;
    const startCoord = line.coords[0];
    const endCoord = line.coords[line.coords.length - 1];

    const srcNode = findOrCreateNodeAtCoord(
      startCoord,
      line.name ? `${line.name} Start` : `Endpoint ${index + 1}A`
    );
    const dstNode = findOrCreateNodeAtCoord(
      endCoord,
      line.name ? `${line.name} End` : `Endpoint ${index + 1}B`
    );

    if (srcNode.id === dstNode.id) {
      warnings.push(
        `Skipped self-loop on "${line.name || `Segment ${index + 1}`}" (endpoints snapped together within ${snappingToleranceMeters}m).`
      );
      return;
    }

    const pairKey = [srcNode.id, dstNode.id].sort().join('--');
    if (seenPipeKeys.has(pairKey)) {
      duplicateIdsDetected += 1;
    }
    seenPipeKeys.add(pairKey);

    let pipeId = line.idHint?.trim() || `IMP-${101 + pipelines.length}`;
    if (pipelines.some((p) => p.id === pipeId)) {
      duplicateIdsDetected += 1;
      pipeId = `IMP-${101 + pipelines.length}-${index + 1}`;
    }

    const computedLength =
      line.lengthKm && line.lengthKm > 0
        ? Number(line.lengthKm.toFixed(2))
        : computePolylineLengthKm(line.coords);

    pipelines.push({
      id: pipeId,
      source: srcNode.id,
      target: dstNode.id,
      length: computedLength,
      capacity: line.capacityMLD ?? null,
      status: line.status ?? 'active',
      lastMaintenance: 'Not available',
      diameterMm: line.diameterMm ?? null,
      coordinates: line.coords,
      dataSource: dataSourceLabel,
      verificationStatus,
      maintenanceNotes: line.notes || `Imported feature: ${line.name}`,
    });
  });

  const projectedNodes = projectCoordinatesToCanvas(nodes);

  return {
    nodes: projectedNodes,
    pipelines,
    snappedMerges,
    warnings,
    duplicateIdsDetected,
  };
}

function parseKmlCoordinates(coordText: string): {
  coords: GeoCoordinate[];
  invalidCount: number;
} {
  const coords: GeoCoordinate[] = [];
  let invalidCount = 0;
  const tokens = coordText.trim().split(/\s+/);
  for (const token of tokens) {
    if (!token) continue;
    const parts = token.split(',');
    if (parts.length < 2) {
      invalidCount += 1;
      continue;
    }
    const lng = Number(parts[0]);
    const lat = Number(parts[1]);
    if (isValidCoord(lat, lng)) {
      coords.push({ lat, lng });
    } else {
      invalidCount += 1;
    }
  }
  return { coords, invalidCount };
}

function parseCsvLines(raw: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else if (ch !== '\r') {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

export function detectImportFormat(
  raw: string,
  fileName?: string
): Exclude<ImportFormat, 'auto'> {
  const ext = fileName?.split('.').pop()?.toLowerCase();
  if (ext === 'kml') return 'kml';
  if (ext === 'geojson') return 'geojson';
  if (ext === 'csv') return 'csv';
  if (ext === 'json') return 'json';

  const trimmed = raw.trim();
  if (trimmed.startsWith('<')) return 'kml';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (
        parsed.type === 'FeatureCollection' ||
        parsed.type === 'Feature' ||
        Array.isArray(parsed.features)
      ) {
        return 'geojson';
      }
    } catch {
      // fall through
    }
    return 'json';
  }
  return 'csv';
}

export function validateAndPreviewImport(
  rawContent: string,
  options: ImportOptions,
  fileName?: string
): ImportPreviewResult {
  const format =
    options.format && options.format !== 'auto'
      ? options.format
      : detectImportFormat(rawContent, fileName);

  const errors: string[] = [];
  const warnings: string[] = [];
  const tolerance = Math.max(0, options.snappingToleranceMeters ?? 25);

  const defaultSource =
    options.dataSource?.trim() ||
    (format === 'kml' || format === 'geojson'
      ? 'OpenCity / BWSSB Geospatial Import'
      : 'User-Supplied Infrastructure File');
  const defaultWebsite =
    options.sourceWebsite?.trim() ||
    'https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru';
  const defaultName =
    options.datasetName?.trim() ||
    (fileName
      ? fileName.replace(/\.[^.]+$/, '')
      : 'Imported Bengaluru Water Network');
  const dataType: DataOriginType = options.dataType ?? 'Real-world reference';
  const verificationStatus: VerificationStatus =
    dataType === 'Simulated demo'
      ? 'Simulated Demo Data'
      : 'Public geographical reference';

  let nodes: WaterNode[] = [];
  let pipelines: Pipeline[] = [];
  let pointFeatures = 0;
  let lineFeatures = 0;
  let snappedMerges = 0;
  let duplicateIdsDetected = 0;
  let invalidCoordinatesSkipped = 0;

  if (!rawContent.trim()) {
    return {
      ok: false,
      detectedFormat: format,
      errors: ['Input content is empty. Upload a file or paste valid data.'],
      warnings: [],
      stats: {
        geographicalFeatures: 0,
        pointFeatures: 0,
        lineFeatures: 0,
        nodesCreated: 0,
        pipelinesCreated: 0,
        snappedMerges: 0,
        disconnectedComponents: 0,
        missingCapacityCount: 0,
        duplicateIdsDetected: 0,
        invalidCoordinatesSkipped: 0,
      },
      previewDataset: null,
    };
  }

  try {
    if (format === 'kml') {
      if (typeof DOMParser === 'undefined') {
        errors.push('XML/KML parser is only available in browser runtime.');
      } else {
        const doc = new DOMParser().parseFromString(rawContent, 'text/xml');
        const parserErr = doc.querySelector('parsererror');
        if (parserErr) {
          errors.push('Malformed KML XML: unable to parse document.');
        } else {
          const placemarks = Array.from(doc.querySelectorAll('Placemark'));
          const points: RawPointFeature[] = [];
          const lines: RawLineFeature[] = [];

          placemarks.forEach((pm, idx) => {
            const name =
              pm.querySelector('name')?.textContent?.trim() ||
              `KML Feature ${idx + 1}`;
            const description =
              pm.querySelector('description')?.textContent?.trim() || '';

            // Read ExtendedData / SimpleData attributes
            const props: Record<string, string> = {};
            pm.querySelectorAll('Data').forEach((d) => {
              const key = d.getAttribute('name')?.toLowerCase();
              const val = d.querySelector('value')?.textContent?.trim();
              if (key && val) props[key] = val;
            });
            pm.querySelectorAll('SimpleData').forEach((sd) => {
              const key = sd.getAttribute('name')?.toLowerCase();
              const val = sd.textContent?.trim();
              if (key && val) props[key] = val;
            });

            const pointEl = pm.querySelector('Point > coordinates');
            if (pointEl?.textContent) {
              const parsed = parseKmlCoordinates(pointEl.textContent);
              invalidCoordinatesSkipped += parsed.invalidCount;
              if (parsed.coords.length > 0) {
                pointFeatures += 1;
                points.push({
                  name,
                  typeHint: props.type || props.category || props.node_type,
                  zone: props.zone || props.ward || props.division,
                  capacityMLD: parseNumberOrNull(
                    props.capacity || props.capacity_mld
                  ),
                  population: parseNumberOrNull(props.population),
                  coord: parsed.coords[0],
                  notes: description || undefined,
                });
              }
            }

            const lineEls = Array.from(
              pm.querySelectorAll('LineString > coordinates')
            );
            lineEls.forEach((le, lineIdx) => {
              if (!le.textContent) return;
              const parsed = parseKmlCoordinates(le.textContent);
              invalidCoordinatesSkipped += parsed.invalidCount;
              if (parsed.coords.length >= 2) {
                lineFeatures += 1;
                lines.push({
                  idHint: props.id || props.pipe_id || undefined,
                  name:
                    lineEls.length > 1 ? `${name} (${lineIdx + 1})` : name,
                  coords: parsed.coords,
                  lengthKm: parseNumberOrNull(props.length || props.length_km),
                  capacityMLD: parseNumberOrNull(
                    props.capacity || props.capacity_mld
                  ),
                  diameterMm: parseNumberOrNull(
                    props.diameter || props.size || props.diameter_mm
                  ),
                  status: normalizePipelineStatus(props.status),
                  notes: description || undefined,
                });
              }
            });
          });

          if (points.length === 0 && lines.length === 0) {
            errors.push(
              'No valid Point or LineString geographical features found in KML.'
            );
          } else {
            const built = buildGraphFromGeoFeatures(
              points,
              lines,
              tolerance,
              defaultSource,
              verificationStatus
            );
            nodes = built.nodes;
            pipelines = built.pipelines;
            snappedMerges = built.snappedMerges;
            duplicateIdsDetected += built.duplicateIdsDetected;
            warnings.push(...built.warnings);
          }
        }
      }
    } else if (format === 'geojson') {
      const parsed = JSON.parse(rawContent) as {
        type?: string;
        features?: Array<{
          type?: string;
          id?: string | number;
          properties?: Record<string, unknown>;
          geometry?: {
            type?: string;
            coordinates?: unknown;
          };
        }>;
        geometry?: {
          type?: string;
          coordinates?: unknown;
        };
        properties?: Record<string, unknown>;
      };

      const featureList =
        parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)
          ? parsed.features
          : parsed.type === 'Feature'
            ? [parsed]
            : [];

      if (featureList.length === 0) {
        errors.push(
          'Invalid GeoJSON: expected a FeatureCollection or Feature with features.'
        );
      } else {
        const points: RawPointFeature[] = [];
        const lines: RawLineFeature[] = [];

        const extractCoordsArray = (rawCoords: unknown): GeoCoordinate[] => {
          if (!Array.isArray(rawCoords)) return [];
          const out: GeoCoordinate[] = [];
          for (const item of rawCoords) {
            if (Array.isArray(item) && item.length >= 2) {
              const lng = Number(item[0]);
              const lat = Number(item[1]);
              if (isValidCoord(lat, lng)) {
                out.push({ lat, lng });
              } else {
                invalidCoordinatesSkipped += 1;
              }
            }
          }
          return out;
        };

        featureList.forEach((feat, idx) => {
          const props = feat.properties ?? {};
          const geom = feat.geometry;
          if (!geom) return;

          const name = String(
            props.name ?? props.Name ?? props.id ?? `GeoJSON Feature ${idx + 1}`
          );

          if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
            const lng = Number(geom.coordinates[0]);
            const lat = Number(geom.coordinates[1]);
            if (isValidCoord(lat, lng)) {
              pointFeatures += 1;
              points.push({
                name,
                typeHint: String(props.type ?? props.category ?? ''),
                zone: String(props.zone ?? props.ward ?? ''),
                capacityMLD: parseNumberOrNull(
                  props.capacity ?? props.capacity_mld
                ),
                population: parseNumberOrNull(props.population),
                coord: { lat, lng },
                notes: props.notes ? String(props.notes) : undefined,
              });
            } else {
              invalidCoordinatesSkipped += 1;
            }
          } else if (geom.type === 'LineString') {
            const coords = extractCoordsArray(geom.coordinates);
            if (coords.length >= 2) {
              lineFeatures += 1;
              lines.push({
                idHint: props.pipeline_id
                  ? String(props.pipeline_id)
                  : props.id
                    ? String(props.id)
                    : undefined,
                name,
                coords,
                lengthKm: parseNumberOrNull(props.length ?? props.length_km),
                capacityMLD: parseNumberOrNull(
                  props.capacity ?? props.capacity_mld
                ),
                diameterMm: parseNumberOrNull(
                  props.diameter ?? props.diameter_mm ?? props.size
                ),
                status: normalizePipelineStatus(
                  props.status ? String(props.status) : undefined
                ),
                notes: props.notes ? String(props.notes) : undefined,
              });
            }
          } else if (
            geom.type === 'MultiLineString' &&
            Array.isArray(geom.coordinates)
          ) {
            geom.coordinates.forEach((subLine, subIdx) => {
              const coords = extractCoordsArray(subLine);
              if (coords.length >= 2) {
                lineFeatures += 1;
                lines.push({
                  idHint: props.id ? `${props.id}-${subIdx + 1}` : undefined,
                  name: `${name} (${subIdx + 1})`,
                  coords,
                  lengthKm: parseNumberOrNull(props.length ?? props.length_km),
                  capacityMLD: parseNumberOrNull(
                    props.capacity ?? props.capacity_mld
                  ),
                  diameterMm: parseNumberOrNull(
                    props.diameter ?? props.diameter_mm ?? props.size
                  ),
                  status: normalizePipelineStatus(
                    props.status ? String(props.status) : undefined
                  ),
                });
              }
            });
          }
        });

        if (points.length === 0 && lines.length === 0) {
          errors.push(
            'GeoJSON contained no valid Point, LineString, or MultiLineString coordinates.'
          );
        } else {
          const built = buildGraphFromGeoFeatures(
            points,
            lines,
            tolerance,
            defaultSource,
            verificationStatus
          );
          nodes = built.nodes;
          pipelines = built.pipelines;
          snappedMerges = built.snappedMerges;
          duplicateIdsDetected += built.duplicateIdsDetected;
          warnings.push(...built.warnings);
        }
      }
    } else if (format === 'csv') {
      const rows = parseCsvLines(rawContent);
      if (rows.length < 2) {
        errors.push('CSV must include a header row and at least one data row.');
      } else {
        const headers = rows[0].map((h) => h.toLowerCase().trim());
        const col = (nameList: string[]) =>
          headers.findIndex((h) => nameList.includes(h));

        const idIdx = col(['id', 'pipeline_id', 'node_id']);
        const srcIdx = col(['source', 'from', 'source_id']);
        const dstIdx = col(['target', 'to', 'destination', 'target_id']);
        const srcLatIdx = col(['source_lat', 'from_lat']);
        const srcLngIdx = col(['source_lng', 'from_lng']);
        const dstLatIdx = col(['target_lat', 'to_lat']);
        const dstLngIdx = col(['target_lng', 'to_lng']);
        const lenIdx = col(['length', 'length_km']);
        const capIdx = col(['capacity', 'capacity_mld']);
        const diamIdx = col(['diameter', 'diameter_mm', 'size']);
        const statusIdx = col(['status']);

        if (srcIdx !== -1 && dstIdx !== -1) {
          const nodeMap = new Map<string, WaterNode>();
          const seenPipeIds = new Set<string>();

          const ensureNode = (
            id: string,
            lat?: number,
            lng?: number
          ): WaterNode => {
            const existing = nodeMap.get(id);
            if (existing) return existing;
            const coord =
              lat !== undefined &&
              lng !== undefined &&
              isValidCoord(lat, lng)
                ? { lat, lng }
                : undefined;
            const created: WaterNode = {
              id,
              name: id,
              type: inferNodeType(undefined, id),
              status: 'operational',
              position: { x: 0, y: 0 },
              zone: 'CSV Imported Zone',
              coordinates: coord,
              capacityMLD: null,
              dataSource: defaultSource,
              verificationStatus,
            };
            nodeMap.set(id, created);
            return created;
          };

          for (let r = 1; r < rows.length; r += 1) {
            const row = rows[r];
            const sourceId = row[srcIdx]?.trim();
            const targetId = row[dstIdx]?.trim();
            if (!sourceId || !targetId) continue;

            const sLat =
              srcLatIdx !== -1 ? Number(row[srcLatIdx]) : undefined;
            const sLng =
              srcLngIdx !== -1 ? Number(row[srcLngIdx]) : undefined;
            const dLat =
              dstLatIdx !== -1 ? Number(row[dstLatIdx]) : undefined;
            const dLng =
              dstLngIdx !== -1 ? Number(row[dstLngIdx]) : undefined;

            const sNode = ensureNode(sourceId, sLat, sLng);
            const dNode = ensureNode(targetId, dLat, dLng);

            let pid =
              idIdx !== -1 && row[idIdx] ? row[idIdx] : `CSV-${100 + r}`;
            if (seenPipeIds.has(pid)) {
              duplicateIdsDetected += 1;
              pid = `${pid}-${r}`;
            }
            seenPipeIds.add(pid);

            const explicitLen =
              lenIdx !== -1 ? parseNumberOrNull(row[lenIdx]) : null;
            const computedLen =
              explicitLen ??
              (sNode.coordinates && dNode.coordinates
                ? computePolylineLengthKm([
                    sNode.coordinates,
                    dNode.coordinates,
                  ])
                : 1.5);

            lineFeatures += 1;
            pipelines.push({
              id: pid,
              source: sNode.id,
              target: dNode.id,
              length: computedLen,
              capacity:
                capIdx !== -1 ? parseNumberOrNull(row[capIdx]) : null,
              diameterMm:
                diamIdx !== -1 ? parseNumberOrNull(row[diamIdx]) : null,
              status:
                statusIdx !== -1
                  ? normalizePipelineStatus(row[statusIdx])
                  : 'active',
              lastMaintenance: 'Not available',
              dataSource: defaultSource,
              verificationStatus,
            });
          }

          nodes = Array.from(nodeMap.values());
          const hasGeo = nodes.some((n) => Boolean(n.coordinates));
          if (hasGeo) {
            nodes = projectCoordinatesToCanvas(nodes);
          } else {
            nodes = nodes.map((n, idx) => ({
              ...n,
              position: {
                x: 80 + (idx % 4) * 260,
                y: 80 + Math.floor(idx / 4) * 140,
              },
            }));
          }
        } else {
          errors.push(
            'CSV header must include "source" and "target" columns for pipeline edges.'
          );
        }
      }
    } else if (format === 'json') {
      const parsed = JSON.parse(rawContent) as Partial<NetworkDataset>;
      if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.pipelines)) {
        errors.push(
          'Invalid JSON: expected "nodes" and "pipelines" arrays.'
        );
      } else {
        const seenNodeIds = new Set<string>();
        const validNodes: WaterNode[] = [];

        for (let i = 0; i < parsed.nodes.length; i += 1) {
          const n = parsed.nodes[i];
          if (!n.id || !n.name || !n.type) {
            errors.push(`Node at index ${i} is missing id, name, or type.`);
            continue;
          }
          if (seenNodeIds.has(n.id)) {
            duplicateIdsDetected += 1;
            warnings.push(`Duplicate node ID "${n.id}" skipped.`);
            continue;
          }
          seenNodeIds.add(n.id);
          if (
            n.coordinates &&
            !isValidCoord(n.coordinates.lat, n.coordinates.lng)
          ) {
            invalidCoordinatesSkipped += 1;
            warnings.push(
              `Invalid coordinates on node "${n.id}" ignored.`
            );
          }
          validNodes.push({
            ...n,
            zone: n.zone || 'Imported Zone',
            status: n.status || 'operational',
            position: n.position ?? {
              x: 80 + (i % 4) * 260,
              y: 80 + Math.floor(i / 4) * 140,
            },
          });
        }

        const validPipes: Pipeline[] = [];
        for (let i = 0; i < parsed.pipelines.length; i += 1) {
          const p = parsed.pipelines[i];
          if (!p.id || !p.source || !p.target) {
            errors.push(
              `Pipeline at index ${i} is missing id, source, or target.`
            );
            continue;
          }
          if (!seenNodeIds.has(p.source) || !seenNodeIds.has(p.target)) {
            warnings.push(
              `Pipeline "${p.id}" references missing endpoint (${p.source} or ${p.target}).`
            );
            continue;
          }
          validPipes.push({
            ...p,
            length: typeof p.length === 'number' && p.length > 0 ? p.length : 1.0,
            capacity:
              typeof p.capacity === 'number' && p.capacity > 0
                ? p.capacity
                : null,
            status: p.status ?? 'active',
            lastMaintenance: p.lastMaintenance ?? 'Not available',
          });
        }

        nodes = validNodes;
        pipelines = validPipes;
        pointFeatures = nodes.filter((n) => Boolean(n.coordinates)).length;
        lineFeatures = pipelines.length;
      }
    }
  } catch (err) {
    errors.push(
      err instanceof Error ? err.message : 'Failed to parse input file.'
    );
  }

  // Structural & attribute validation checks
  const disconnectedComponents = countConnectedComponents(nodes, pipelines);
  const missingCapacityCount = pipelines.filter(
    (p) => p.capacity === null || p.capacity === undefined
  ).length;
  const hasReservoir = nodes.some((n) => n.type === 'reservoir');
  const hasNeighbourhood = nodes.some((n) => n.type === 'neighbourhood');

  if (nodes.length > 0 && pipelines.length === 0) {
    warnings.push(
      'Imported dataset contains nodes but no connected pipelines.'
    );
  }
  if (disconnectedComponents > 1) {
    warnings.push(
      `Detected ${disconnectedComponents} disconnected sub-networks. Adjust snapping tolerance or manually connect nodes in the Network Simulator.`
    );
  }
  if (nodes.length > 0 && !hasReservoir) {
    warnings.push(
      'No Central Reservoir node detected. Add or convert a node to Reservoir in the Simulator to anchor BFS & Dijkstra routing.'
    );
  }
  if (nodes.length > 0 && !hasNeighbourhood) {
    warnings.push(
      'No Residential Neighbourhood nodes detected. Add or designate Neighbourhood nodes to compute Affected Areas.'
    );
  }
  if (missingCapacityCount > 0) {
    warnings.push(
      `${missingCapacityCount} pipeline(s) lack capacity data and are marked "Not available" (length-based routing still works).`
    );
  }
  if (invalidCoordinatesSkipped > 0) {
    warnings.push(
      `Ignored ${invalidCoordinatesSkipped} invalid coordinate pair(s).`
    );
  }

  const geographicalFeatures = pointFeatures + lineFeatures;

  const metadata: DatasetMetadata = {
    datasetName: defaultName,
    dataSource: defaultSource,
    sourceWebsite: defaultWebsite,
    importDate: new Date().toISOString().slice(0, 10),
    geographicalFeatureCount: geographicalFeatures,
    dataType,
    verificationStatus,
    operationalDataNote:
      missingCapacityCount > 0
        ? 'Operational capacity/flow/pressure not available in source file; marked "Not available". Connectivity & shortest-path use geographical line lengths.'
        : 'User-imported network configuration.',
    isImported: true,
    snappingToleranceMeters: tolerance,
  };

  const previewDataset: NetworkDataset | null =
    errors.length === 0 && (nodes.length > 0 || pipelines.length > 0)
      ? {
          id: `imported-${Date.now()}`,
          name: defaultName,
          region: 'Bengaluru / Imported Geospatial Grid',
          nodes,
          pipelines,
          activities: [
            {
              id: `ACT-IMP-${Date.now()}`,
              timestamp: new Date().toISOString(),
              type: 'import',
              title: `Imported ${defaultName}`,
              description: `Parsed ${geographicalFeatures} geographical feature(s) into ${nodes.length} nodes and ${pipelines.length} pipelines (${format.toUpperCase()}).`,
              severity: warnings.length > 0 ? 'warning' : 'success',
            },
          ],
          lastUpdated: new Date().toISOString(),
          metadata,
        }
      : null;

  return {
    ok: errors.length === 0 && previewDataset !== null,
    detectedFormat: format,
    errors,
    warnings,
    stats: {
      geographicalFeatures,
      pointFeatures,
      lineFeatures,
      nodesCreated: nodes.length,
      pipelinesCreated: pipelines.length,
      snappedMerges,
      disconnectedComponents,
      missingCapacityCount,
      duplicateIdsDetected,
      invalidCoordinatesSkipped,
    },
    previewDataset,
  };
}
