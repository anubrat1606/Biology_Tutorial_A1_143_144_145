# Slime Mold Urban Intelligence

An interactive, browser-based demo that applies slime mold–inspired network formation to urban planning. Users place population centers, hospitals, offices, and obstacles on a real map, then watch a bio-inspired algorithm grow and prune routes using real road data from OSRM.

## What this project shows
- Interactive Leaflet map with city presets (Custom, Tokyo, Delhi) and custom node/obstacle placement.
- Bio-inspired network growth that builds a Minimum Spanning Tree (MST) over user-defined nodes, then follows real roads via OSRM routing.
- Animated route revelation with strength-based styling and presentation mode for storytelling.
- Disaster simulation that breaks a route, inserts an obstacle, and re-optimizes.
- Side-by-side canvas comparison of human-planned vs. slime-optimized networks.

## Algorithm pipeline
1. **Input graph**: User adds nodes (population centers, hospitals, offices) and optional obstacles.
2. **Edge weights**: Compute pairwise geographic distances with the Haversine formula:
   $$d = 2 R \arcsin\Big(\sqrt{\sin^2\tfrac{\Delta\phi}{2} + \cos\phi_1 \cos\phi_2 \sin^2\tfrac{\Delta\lambda}{2}}\Big)$$
   where $R = 6371000$ m.
3. **Spanning structure (growth skeleton)**: Run Kruskal's algorithm with union-find on all weighted edges to build an MST (routes needed to connect all nodes with minimal total length).
4. **Real-world embedding**: For each MST edge, request a road-following path from the OSRM demo server (`/route/v1/driving`). Cache responses to avoid duplicate network calls.
5. **Route strength heuristics**: Prioritize critical infrastructure—edges touching hospitals receive highest strength, offices slightly lower, others default.
6. **Animated reveal**: Incrementally draw polylines along OSRM coordinates; add glow for stronger routes. When complete, convert to final styled polylines with popups (distance, duration, efficiency).
7. **Disaster handling**: Randomly pick a route, mark a break point, insert an obstacle, clear the cache, then rerun the pipeline to reroute around the failure.

## Key files
- index.html — layout and sections (hero, simulation controls, comparison, translation cards, use cases, presentation overlay).
- style.css — glassmorphism styling, layout grid, buttons, cards, and animations.
- main.js — Leaflet map setup, MST computation, OSRM routing, animation loop, disaster simulation, presentation mode, and UI event wiring.

## Dependencies and services
- Leaflet (map rendering) with Carto Dark tiles.
- OSRM demo server for routing; works without an API key but is rate-limited.
- No build step required; plain HTML/JS/CSS.

## Architecture (maps, API, bio-mimicry)
- **Map layer**: Leaflet with Carto dark tiles (`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`).
- **Routing API**: OSRM demo server, endpoint pattern `https://router.project-osrm.org/route/v1/driving/{startLng},{startLat};{endLng},{endLat}?overview=full&geometries=geojson`; returns road-following polylines plus distance/duration.
- **Growth logic**: Haversine distances → Kruskal MST (union–find) to pick the minimal backbone → for each MST edge fetch OSRM route and cache it → assign strengths (hospital > office > general) → animated reveal with glow → finalize styled routes with popups.
- **Adaptation**: Disaster mode picks a route, inserts an obstacle, clears the cache, and reruns the MST + routing pipeline to mimic slime mold rerouting around damage.
- **Presentation/UX**: Hero canvas tendrils, side-by-side comparison canvas (human grid vs slime-optimized), and presentation mode that steps through phases automatically.

## How to run locally
1. Clone or download the repo.
2. From the project root, serve the folder with any static server, for example:
   - `python -m http.server 8000`
   - or `npx serve .`
3. Open http://localhost:8000 in a browser. Allow geolocation if prompted (not required for core features).

## Usage tips
- Use the **Tools** panel to switch between adding population nodes, hospitals, offices, or obstacles.
- Try a preset city, then click **Run Simulation** to see MST-based routing on real roads.
- **Simulate Disaster** to watch the network adapt and rebuild around a blockage.
- Presentation mode walks through the phases automatically for demos.

## Future ideas
- Multi-objective scoring (time, cost, resilience) instead of simple strength heuristics.
- User-defined edge penalties for obstacles or congestion layers.
- Export/import of scenarios and generated networks.
- Alternative base maps and offline OSRM container for predictable routing.
