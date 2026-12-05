# AQUAGRID — Smart Water Distribution Network

An interactive **Next.js (App Router) + TypeScript** infrastructure monitoring and graph simulation platform aligned with **SDG 6: Clean Water and Sanitation**.

## Live Website

- **Main Website (Overview Dashboard)**: https://shreyassm2007.github.io/WATER-NETWORK-MANAGEMENT/
- **Interactive Network Simulator**: https://shreyassm2007.github.io/WATER-NETWORK-MANAGEMENT/simulator/
- **Data Import & Settings**: https://shreyassm2007.github.io/WATER-NETWORK-MANAGEMENT/settings/

## Core Capabilities

- **Interactive Network Simulator (`@xyflow/react`)**: Drag-and-drop water network nodes (`Central Reservoir`, `Treatment Plant`, `Pumping Station`, `Water Tank`, `Residential Neighbourhood`), create pipeline connections, inspect assets, simulate leaks/blockages/maintenance, and restore corridors in real time.
- **Graph Algorithms (`src/lib/graph.ts`)**:
  - **BFS**: Reservoir-anchored reachability and affected area detection.
  - **DFS**: Connected component and spanning-tree traversal preview.
  - **Dijkstra's Shortest Path**: Weighted by pipeline length (`km`) to compute primary and alternative bypass routes.
- **Real-World Geospatial Import & Validation (`src/lib/importer.ts`)**:
  - Supports **KML**, **GeoJSON**, **CSV**, and **JSON** (designed for public geospatial layers such as [OpenCity BWSSB Water Supply Lines](https://www.data.opencity.in/dataset/bwssb-water-supply-lines-map-of-bengaluru), [India-WRIS](https://indiawris.gov.in/), and [NWIC](https://nwic.gov.in/)).
  - Configurable endpoint snapping tolerance and anti-false-intersection graph construction.
  - Validation preview with duplicate checks, coordinate validation, disconnected component warnings, and explicit provenance labeling (`Real-world reference` vs. `Simulated Demo Data` vs. `Not available`).
- **Browser LocalStorage Persistence**: Saves datasets, node coordinates, pipeline statuses, and preferences locally with JSON export/import and demo reset.

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Static Export for GitHub Pages

```powershell
$env:GITHUB_PAGES="true"
$env:NEXT_PUBLIC_BASE_PATH="/WATER-NETWORK-MANAGEMENT"
npm run build
```

The static bundle is generated in `./out` and deployed to the `gh-pages` branch.
