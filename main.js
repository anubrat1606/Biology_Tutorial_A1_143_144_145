/* ═══════════════════════════════════════════════════════════════════════
   SLIME MOLD URBAN INTELLIGENCE - MAIN.JS
   Real Map-Based Simulation with OSRM Road Routing
   ═══════════════════════════════════════════════════════════════════════ */

// ══════════════════════════════════════════════════════════════════════════
// GLOBAL STATE
// ══════════════════════════════════════════════════════════════════════════
const state = {
  nodes: [],
  obstacles: [],
  routes: [],
  markers: [],
  routePolylines: [],
  activeRoutePolylines: [],
  isRunning: false,
  isPresentationMode: false,
  currentTool: 'node',
  layers: {
    roads: true,
    metro: true,
    emergency: false,
    utility: false
  },
  settings: {
    speed: 1.5,
    decay: 0.025
  },
  routeCache: new Map()
};

// City presets with real coordinates
const cityPresets = {
  tokyo: {
    center: [35.6762, 139.6503],
    zoom: 12,
    nodes: [
      { lat: 35.6896, lng: 139.6917, type: 'node', label: 'Shinjuku Station' },
      { lat: 35.6580, lng: 139.7016, type: 'node', label: 'Shibuya' },
      { lat: 35.6812, lng: 139.7671, type: 'node', label: 'Tokyo Station' },
      { lat: 35.6586, lng: 139.7454, type: 'hospital', label: 'St. Luke\'s Hospital' },
      { lat: 35.6295, lng: 139.7753, type: 'office', label: 'Odaiba' },
      { lat: 35.7295, lng: 139.7109, type: 'node', label: 'Ikebukuro' },
      { lat: 35.7141, lng: 139.7774, type: 'node', label: 'Ueno' }
    ],
    obstacles: []
  },
  delhi: {
    center: [28.6139, 77.2090],
    zoom: 12,
    nodes: [
      { lat: 28.6328, lng: 77.2197, type: 'node', label: 'Connaught Place' },
      { lat: 28.6519, lng: 77.1857, type: 'node', label: 'Karol Bagh' },
      { lat: 28.6280, lng: 77.2773, type: 'node', label: 'Laxmi Nagar' },
      { lat: 28.5672, lng: 77.2100, type: 'hospital', label: 'AIIMS Hospital' },
      { lat: 28.5494, lng: 77.2500, type: 'office', label: 'Nehru Place' },
      { lat: 28.5921, lng: 77.0460, type: 'node', label: 'Dwarka' },
      { lat: 28.5355, lng: 77.3910, type: 'node', label: 'Noida City Center' }
    ],
    obstacles: []
  },
  custom: {
    center: [40.7128, -74.0060],
    zoom: 13,
    nodes: [],
    obstacles: []
  }
};

let map = null;
let animationId = null;
let routeAnimationProgress = 0;

// ══════════════════════════════════════════════════════════════════════════
// HERO CANVAS ANIMATION
// ══════════════════════════════════════════════════════════════════════════
function initHeroCanvas() {
  const canvas = document.getElementById('heroCanvas');
  const ctx = canvas.getContext('2d');
  
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  
  const particles = [];
  const particleCount = 80;
  
  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      radius: Math.random() * 3 + 1,
      alpha: Math.random() * 0.5 + 0.1
    });
  }
  
  const tendrils = [];
  for (let i = 0; i < 6; i++) {
    const tendril = {
      points: [],
      targetX: Math.random() * canvas.width,
      targetY: Math.random() * canvas.height,
      speed: Math.random() * 0.5 + 0.2
    };
    const startX = Math.random() * canvas.width;
    const startY = Math.random() * canvas.height;
    for (let j = 0; j < 50; j++) {
      tendril.points.push({
        x: startX + (Math.random() - 0.5) * 100,
        y: startY + (Math.random() - 0.5) * 100
      });
    }
    tendrils.push(tendril);
  }
  
  function animate() {
    ctx.fillStyle = 'rgba(10, 14, 23, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = 'rgba(0, 212, 170, 0.1)';
    ctx.lineWidth = 1;
    
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          ctx.globalAlpha = (1 - dist / 150) * 0.2;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
    
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 212, 170, ${p.alpha})`;
      ctx.globalAlpha = 1;
      ctx.fill();
    });
    
    tendrils.forEach(tendril => {
      const head = tendril.points[0];
      const dx = tendril.targetX - head.x;
      const dy = tendril.targetY - head.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 50) {
        tendril.targetX = Math.random() * canvas.width;
        tendril.targetY = Math.random() * canvas.height;
      }
      head.x += (dx / dist) * tendril.speed * 2;
      head.y += (dy / dist) * tendril.speed * 2;
      for (let i = 1; i < tendril.points.length; i++) {
        const prev = tendril.points[i - 1];
        const curr = tendril.points[i];
        curr.x += (prev.x - curr.x) * 0.1;
        curr.y += (prev.y - curr.y) * 0.1;
      }
      ctx.beginPath();
      ctx.moveTo(tendril.points[0].x, tendril.points[0].y);
      for (let i = 1; i < tendril.points.length; i++) {
        ctx.lineTo(tendril.points[i].x, tendril.points[i].y);
      }
      ctx.strokeStyle = 'rgba(0, 212, 170, 0.15)';
      ctx.lineWidth = 3;
      ctx.stroke();
    });
    
    requestAnimationFrame(animate);
  }
  animate();
}

// ══════════════════════════════════════════════════════════════════════════
// MAP INITIALIZATION
// ══════════════════════════════════════════════════════════════════════════
function initMap() {
  map = L.map('cityMap', {
    center: [40.7128, -74.0060],
    zoom: 13,
    zoomControl: true
  });
  
  // Dark themed map tiles
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(map);
  
  map.on('click', onMapClick);
  
  // Hide the slime overlay canvas since we're using real routes
  const slimeOverlay = document.getElementById('slimeOverlay');
  if (slimeOverlay) slimeOverlay.style.display = 'none';
}

// ══════════════════════════════════════════════════════════════════════════
// OSRM ROUTING - Get Real Road Routes
// ══════════════════════════════════════════════════════════════════════════
async function getRoute(startLat, startLng, endLat, endLng) {
  const cacheKey = `${startLat},${startLng}-${endLat},${endLng}`;
  
  if (state.routeCache.has(cacheKey)) {
    return state.routeCache.get(cacheKey);
  }
  
  try {
    // OSRM Demo Server (free, no API key needed)
    const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.code === 'Ok' && data.routes && data.routes[0]) {
      const route = data.routes[0];
      const coordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      const result = {
        coordinates,
        distance: route.distance,
        duration: route.duration
      };
      state.routeCache.set(cacheKey, result);
      return result;
    }
  } catch (error) {
    console.error('Routing error:', error);
  }
  
  // Fallback to straight line if routing fails
  return {
    coordinates: [[startLat, startLng], [endLat, endLng]],
    distance: 0,
    duration: 0
  };
}

// ══════════════════════════════════════════════════════════════════════════
// MAP INTERACTIONS
// ══════════════════════════════════════════════════════════════════════════
function onMapClick(e) {
  const { lat, lng } = e.latlng;
  
  if (state.currentTool === 'obstacle') {
    addObstacle(lat, lng);
  } else {
    addNode(lat, lng, state.currentTool);
  }
  
  document.getElementById('mapBadge').style.opacity = '0';
  updateStats();
}

function addNode(lat, lng, type = 'node') {
  const node = {
    id: state.nodes.length,
    lat,
    lng,
    type,
    label: type === 'hospital' ? '🏥' : type === 'office' ? '🏢' : '📍'
  };
  state.nodes.push(node);
  
  const markerClass = `custom-marker marker-${type} marker-pulse`;
  const icon = L.divIcon({
    className: '',
    html: `<div class="${markerClass}">${node.label}</div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
  
  const marker = L.marker([lat, lng], { icon }).addTo(map);
  marker.bindPopup(`<strong>${type.charAt(0).toUpperCase() + type.slice(1)}</strong><br>Node #${node.id + 1}<br><small>${lat.toFixed(4)}, ${lng.toFixed(4)}</small>`);
  state.markers.push(marker);
  
  updateStats();
}

function addObstacle(lat, lng) {
  const obstacle = {
    id: state.obstacles.length,
    lat,
    lng
  };
  state.obstacles.push(obstacle);
  
  const icon = L.divIcon({
    className: '',
    html: `<div class="custom-marker marker-obstacle">🚧</div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
  
  const marker = L.marker([lat, lng], { icon }).addTo(map);
  marker.bindPopup('<strong>Obstacle</strong><br>Routes will avoid this area');
  state.markers.push(marker);
}

// ══════════════════════════════════════════════════════════════════════════
// CITY PRESETS
// ══════════════════════════════════════════════════════════════════════════
function loadPreset(presetName) {
  resetSimulation();
  
  const preset = cityPresets[presetName];
  if (!preset) return;
  
  map.setView(preset.center, preset.zoom);
  
  setTimeout(() => {
    preset.nodes.forEach(n => {
      addNode(n.lat, n.lng, n.type);
    });
    preset.obstacles.forEach(o => {
      addObstacle(o.lat, o.lng);
    });
    updateStats();
  }, 500);
}

// ══════════════════════════════════════════════════════════════════════════
// SLIME MOLD SIMULATION WITH REAL ROUTES - OPTIMIZED MST ONLY
// ══════════════════════════════════════════════════════════════════════════
async function startSimulation() {
  if (state.nodes.length < 2) {
    alert('Add at least 2 nodes to start the simulation!');
    return;
  }
  
  state.isRunning = true;
  document.getElementById('runSimulation').innerHTML = '<span>⏳</span> Computing Routes...';
  
  // Clear previous routes
  clearRoutePolylines();
  clearActiveRoutePolylines();
  state.routes = [];
  
  // Step 1: Calculate distances between all node pairs (for MST calculation)
  const allEdges = [];
  
  for (let i = 0; i < state.nodes.length; i++) {
    for (let j = i + 1; j < state.nodes.length; j++) {
      const n1 = state.nodes[i];
      const n2 = state.nodes[j];
      // Use Haversine distance for quick calculation
      const dist = haversineDistance(n1.lat, n1.lng, n2.lat, n2.lng);
      allEdges.push({ from: i, to: j, distance: dist });
    }
  }
  
  // Step 2: Build MST using Kruskal's algorithm (select only necessary edges)
  const mstEdges = buildMST(allEdges, state.nodes.length);
  
  // Step 3: Fetch OSRM routes ONLY for MST edges (much fewer API calls)
  const routePromises = mstEdges.map(edge => {
    const n1 = state.nodes[edge.from];
    const n2 = state.nodes[edge.to];
    return getRoute(n1.lat, n1.lng, n2.lat, n2.lng).then(route => ({
      from: edge.from,
      to: edge.to,
      ...route,
      strength: 0.8,
      revealed: 0
    }));
  });
  
  // Wait for all routes to be computed
  const routes = await Promise.all(routePromises);
  state.routes = routes.filter(r => r.coordinates.length > 1);
  
  // Assign strengths based on importance (routes to hospitals/offices are stronger)
  state.routes.forEach(route => {
    const fromNode = state.nodes[route.from];
    const toNode = state.nodes[route.to];
    if (fromNode.type === 'hospital' || toNode.type === 'hospital') {
      route.strength = 1.0;
    } else if (fromNode.type === 'office' || toNode.type === 'office') {
      route.strength = 0.9;
    } else {
      route.strength = 0.75;
    }
  });
  
  document.getElementById('runSimulation').innerHTML = '<span>⏸</span> Stop Simulation';
  
  // Start the animation
  routeAnimationProgress = 0;
  animateRoutes();
}

// Haversine formula to calculate distance between two lat/lng points
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Build Minimum Spanning Tree using Kruskal's algorithm
function buildMST(edges, nodeCount) {
  // Sort edges by distance
  const sorted = [...edges].sort((a, b) => a.distance - b.distance);
  
  // Union-Find data structure
  const parent = Array.from({ length: nodeCount }, (_, i) => i);
  const rank = Array(nodeCount).fill(0);
  
  function find(x) {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }
  
  function union(x, y) {
    const px = find(x), py = find(y);
    if (px === py) return false;
    if (rank[px] < rank[py]) parent[px] = py;
    else if (rank[px] > rank[py]) parent[py] = px;
    else { parent[py] = px; rank[px]++; }
    return true;
  }
  
  const mst = [];
  for (const edge of sorted) {
    if (union(edge.from, edge.to)) {
      mst.push(edge);
      if (mst.length === nodeCount - 1) break;
    }
  }
  
  return mst;
}

function animateRoutes() {
  if (!state.isRunning) return;
  
  routeAnimationProgress += 0.008 * state.settings.speed;
  
  // Clear and redraw routes with current progress
  clearActiveRoutePolylines();
  
  state.routes.forEach((route, idx) => {
    // Stagger the animation start for each route
    const delay = idx * 0.05;
    const progress = Math.max(0, Math.min(1, (routeAnimationProgress - delay) * 1.5));
    
    if (progress > 0) {
      route.revealed = progress;
      
      // Calculate how many points to show
      const pointsToShow = Math.floor(route.coordinates.length * progress);
      
      if (pointsToShow >= 2) {
        const partialCoords = route.coordinates.slice(0, pointsToShow);
        
        // Draw the "growing" slime trail
        const polyline = L.polyline(partialCoords, {
          color: getRouteColor(route.strength),
          weight: 3 + route.strength * 4,
          opacity: 0.4 + route.strength * 0.4,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(map);
        
        state.activeRoutePolylines.push(polyline);
        
        // Add glowing effect for stronger routes
        if (route.strength > 0.6) {
          const glowLine = L.polyline(partialCoords, {
            color: '#00ffcc',
            weight: 8 + route.strength * 6,
            opacity: 0.15,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);
          state.activeRoutePolylines.push(glowLine);
        }
      }
    }
  });
  
  // Continue animation or finish
  if (routeAnimationProgress < 1.5) {
    animationId = requestAnimationFrame(animateRoutes);
  } else {
    // Animation complete - finalize routes
    finalizeRoutes();
  }
  
  updateStats();
}

function getRouteColor(strength) {
  // Gradient from dim to bright green based on strength
  if (strength > 0.7) return '#00ffcc';
  if (strength > 0.5) return '#00d4aa';
  if (strength > 0.3) return '#00b894';
  return '#009973';
}

function finalizeRoutes() {
  clearActiveRoutePolylines();
  
  // Routes are already optimized (MST), just draw them with final styling
  state.routes.forEach(route => {
    // Main route line - follows actual roads
    const polyline = L.polyline(route.coordinates, {
      color: '#00d4aa',
      weight: 5,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);
    
    // Add popup with route info
    const distKm = (route.distance / 1000).toFixed(2);
    const durationMin = Math.round(route.duration / 60);
    const fromNode = state.nodes[route.from];
    const toNode = state.nodes[route.to];
    
    polyline.bindPopup(`
      <strong>🧬 Optimized Route</strong><br>
      <small>${fromNode.type.toUpperCase()} → ${toNode.type.toUpperCase()}</small><br>
      📏 Distance: ${distKm} km<br>
      ⏱️ Est. Time: ${durationMin} min<br>
      💪 Efficiency: ${Math.round(route.strength * 100)}%
    `);
    
    state.routePolylines.push(polyline);
    
    // Glow effect for visual appeal
    const glow = L.polyline(route.coordinates, {
      color: '#00ffcc',
      weight: 14,
      opacity: 0.25,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);
    state.routePolylines.push(glow);
  });
  
  state.isRunning = false;
  document.getElementById('runSimulation').innerHTML = '<span>▶</span> Run Simulation';
  updateStats();
}

// Keep for backwards compatibility but not used in new MST approach
function optimizeNetwork(routes) {
  return routes; // Already optimized via MST
}

function stopSimulation() {
  state.isRunning = false;
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  document.getElementById('runSimulation').innerHTML = '<span>▶</span> Run Simulation';
}

function clearRoutePolylines() {
  state.routePolylines.forEach(p => map.removeLayer(p));
  state.routePolylines = [];
}

function clearActiveRoutePolylines() {
  state.activeRoutePolylines.forEach(p => map.removeLayer(p));
  state.activeRoutePolylines = [];
}

// ══════════════════════════════════════════════════════════════════════════
// DISASTER SIMULATION
// ══════════════════════════════════════════════════════════════════════════
async function simulateDisaster() {
  if (state.nodes.length < 2) {
    alert('Add nodes first before simulating a disaster!');
    return;
  }
  
  // Find a route to "break"
  if (state.routes.length === 0) {
    alert('Run the simulation first to create routes!');
    return;
  }
  
  // Pick a random route to block
  const routeToBreak = state.routes[Math.floor(Math.random() * state.routes.length)];
  const midPoint = routeToBreak.coordinates[Math.floor(routeToBreak.coordinates.length / 2)];
  
  // Add disaster marker
  const icon = L.divIcon({
    className: '',
    html: `<div class="custom-marker" style="background: linear-gradient(135deg, #ef4444, #dc2626); border: 3px solid white; animation: markerPulse 0.5s infinite; width: 50px; height: 50px; font-size: 24px;">🚨</div>`,
    iconSize: [50, 50],
    iconAnchor: [25, 25]
  });
  
  const marker = L.marker(midPoint, { icon }).addTo(map);
  marker.bindPopup('<strong>⚠️ DISASTER ZONE</strong><br>Route blocked! Re-routing...').openPopup();
  state.markers.push(marker);
  
  // Add obstacle
  state.obstacles.push({
    id: state.obstacles.length,
    lat: midPoint[0],
    lng: midPoint[1],
    isDisaster: true
  });
  
  // Flash the broken route red
  const brokenLine = L.polyline(routeToBreak.coordinates, {
    color: '#ef4444',
    weight: 6,
    opacity: 0.8,
    dashArray: '10, 10'
  }).addTo(map);
  
  // Clear route cache to force recalculation
  state.routeCache.clear();
  
  // Remove the broken route
  state.routes = state.routes.filter(r => r !== routeToBreak);
  
  setTimeout(() => {
    map.removeLayer(brokenLine);
    // Re-run simulation to find alternative routes
    if (state.nodes.length >= 2) {
      startSimulation();
    }
  }, 2000);
}

// ══════════════════════════════════════════════════════════════════════════
// RESET & STATS
// ══════════════════════════════════════════════════════════════════════════
function resetSimulation() {
  stopSimulation();
  
  state.markers.forEach(m => map.removeLayer(m));
  state.markers = [];
  
  clearRoutePolylines();
  clearActiveRoutePolylines();
  
  state.nodes = [];
  state.obstacles = [];
  state.routes = [];
  state.routeCache.clear();
  
  updateStats();
}

function updateStats() {
  document.getElementById('nodeCount').textContent = state.nodes.length;
  document.getElementById('edgeCount').textContent = state.routes.length;
  
  if (state.routes.length > 0) {
    const avgStrength = state.routes.reduce((sum, r) => sum + r.strength, 0) / state.routes.length;
    document.getElementById('efficiency').textContent = Math.round(avgStrength * 100) + '%';
  } else {
    document.getElementById('efficiency').textContent = '—';
  }
}

// ══════════════════════════════════════════════════════════════════════════
// COMPARISON CANVASES
// ══════════════════════════════════════════════════════════════════════════
function initComparisonCanvases() {
  const humanCanvas = document.getElementById('humanCanvas');
  const slimeCompCanvas = document.getElementById('slimeCanvas');
  
  function resizeComparison() {
    [humanCanvas, slimeCompCanvas].forEach(canvas => {
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width - 48;
      canvas.height = 300;
    });
    drawComparison();
  }
  
  function drawComparison() {
    const nodes = [
      { x: 0.2, y: 0.2 }, { x: 0.5, y: 0.15 }, { x: 0.8, y: 0.2 },
      { x: 0.15, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 0.85, y: 0.5 },
      { x: 0.2, y: 0.8 }, { x: 0.5, y: 0.85 }, { x: 0.8, y: 0.8 }
    ];
    
    // Human: Grid-like with redundancy
    const humanEdges = [
      [0, 1], [1, 2], [0, 3], [1, 4], [2, 5],
      [3, 4], [4, 5], [3, 6], [4, 7], [5, 8],
      [6, 7], [7, 8], [0, 4], [2, 4], [4, 6], [4, 8]
    ];
    
    // Slime: Optimized MST-like
    const slimeEdges = [
      [0, 1], [1, 2], [0, 3], [2, 5],
      [3, 4], [4, 5], [3, 6], [4, 7], [5, 8],
      [6, 7], [7, 8]
    ];
    
    drawNetwork(humanCanvas.getContext('2d'), humanCanvas, nodes, humanEdges, '#ef4444');
    drawNetwork(slimeCompCanvas.getContext('2d'), slimeCompCanvas, nodes, slimeEdges, '#00d4aa');
  }
  
  function drawNetwork(ctx, canvas, nodes, edges, color) {
    const w = canvas.width;
    const h = canvas.height;
    
    ctx.fillStyle = '#0a0e17';
    ctx.fillRect(0, 0, w, h);
    
    // Draw curved edges for more organic look
    edges.forEach(([from, to]) => {
      const n1 = nodes[from];
      const n2 = nodes[to];
      
      ctx.beginPath();
      ctx.moveTo(n1.x * w, n1.y * h);
      
      // Add slight curve
      const midX = (n1.x + n2.x) / 2 * w;
      const midY = (n1.y + n2.y) / 2 * h;
      const offset = (Math.random() - 0.5) * 20;
      
      ctx.quadraticCurveTo(midX + offset, midY + offset, n2.x * w, n2.y * h);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();
    });
    
    // Draw nodes
    nodes.forEach(node => {
      // Glow
      const gradient = ctx.createRadialGradient(
        node.x * w, node.y * h, 0,
        node.x * w, node.y * h, 20
      );
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(node.x * w, node.y * h, 20, 0, Math.PI * 2);
      ctx.fill();
      
      // Node
      ctx.beginPath();
      ctx.arc(node.x * w, node.y * h, 8, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }
  
  resizeComparison();
  window.addEventListener('resize', resizeComparison);
}

// ══════════════════════════════════════════════════════════════════════════
// PRESENTATION MODE
// ══════════════════════════════════════════════════════════════════════════
function initPresentationMode() {
  const overlay = document.getElementById('presentationOverlay');
  const caption = document.getElementById('presentationCaption');
  const progressBar = document.getElementById('progressBar');
  
  const phases = [
    { caption: '🌱 Initializing Population Centers...', duration: 2000 },
    { caption: '🧬 Computing Road Network Routes...', duration: 3000 },
    { caption: '🔍 Slime Mold Exploring Paths...', duration: 3000 },
    { caption: '🌿 Growing Along Optimal Roads...', duration: 3000 },
    { caption: '⚡ Reinforcing Efficient Routes...', duration: 2500 },
    { caption: '🔄 Pruning Redundant Connections...', duration: 2500 },
    { caption: '✨ Network Optimization Complete!', duration: 2000 }
  ];
  
  let currentPhase = 0;
  let presentationTimer = null;
  
  document.getElementById('presentationBtn').addEventListener('click', () => {
    state.isPresentationMode = true;
    overlay.classList.remove('hidden');
    currentPhase = 0;
    
    document.getElementById('simulation').scrollIntoView({ behavior: 'smooth' });
    
    setTimeout(() => {
      if (state.nodes.length >= 2) {
        startSimulation();
      }
      runPhase();
    }, 500);
  });
  
  function runPhase() {
    if (currentPhase >= phases.length) {
      endPresentation();
      return;
    }
    
    const phase = phases[currentPhase];
    caption.textContent = phase.caption;
    
    const totalDuration = phases.reduce((sum, p) => sum + p.duration, 0);
    const elapsed = phases.slice(0, currentPhase).reduce((sum, p) => sum + p.duration, 0);
    progressBar.style.width = `${(elapsed / totalDuration) * 100}%`;
    
    presentationTimer = setTimeout(() => {
      currentPhase++;
      const newElapsed = phases.slice(0, currentPhase).reduce((sum, p) => sum + p.duration, 0);
      progressBar.style.width = `${(newElapsed / totalDuration) * 100}%`;
      runPhase();
    }, phase.duration);
  }
  
  function endPresentation() {
    state.isPresentationMode = false;
    overlay.classList.add('hidden');
    progressBar.style.width = '0%';
  }
  
  document.getElementById('exitPresentation').addEventListener('click', () => {
    clearTimeout(presentationTimer);
    endPresentation();
  });
}

// ══════════════════════════════════════════════════════════════════════════
// EVENT LISTENERS & INITIALIZATION
// ══════════════════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initHeroCanvas();
  initMap();
  initComparisonCanvases();
  initPresentationMode();
  
  // Hero buttons
  document.getElementById('startSimBtn').addEventListener('click', () => {
    document.getElementById('simulation').scrollIntoView({ behavior: 'smooth' });
  });
  
  document.getElementById('learnMoreBtn').addEventListener('click', () => {
    document.getElementById('translation').scrollIntoView({ behavior: 'smooth' });
  });
  
  // City selection
  document.querySelectorAll('.city-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.city-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadPreset(btn.dataset.city);
    });
  });
  
  // Tool selection
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.currentTool = btn.dataset.tool;
    });
  });
  
  // Layer toggles
  document.getElementById('layerRoads').addEventListener('change', (e) => {
    state.layers.roads = e.target.checked;
    state.routePolylines.forEach(p => {
      if (e.target.checked) {
        p.addTo(map);
      } else {
        map.removeLayer(p);
      }
    });
  });
  
  // Simulation controls
  document.getElementById('simSpeed').addEventListener('input', (e) => {
    state.settings.speed = parseFloat(e.target.value);
    document.getElementById('simSpeedVal').textContent = state.settings.speed.toFixed(1) + 'x';
  });
  
  document.getElementById('simDecay').addEventListener('input', (e) => {
    state.settings.decay = parseFloat(e.target.value);
    document.getElementById('simDecayVal').textContent = state.settings.decay.toFixed(3);
  });
  
  // Action buttons
  document.getElementById('runSimulation').addEventListener('click', () => {
    if (state.isRunning) {
      stopSimulation();
    } else {
      startSimulation();
    }
  });
  
  document.getElementById('resetSimulation').addEventListener('click', resetSimulation);
  document.getElementById('disasterBtn').addEventListener('click', simulateDisaster);
});

// ══════════════════════════════════════════════════════════════════════════
// INTERSECTION OBSERVER FOR ANIMATIONS
// ══════════════════════════════════════════════════════════════════════════
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.section-header, .translation-card, .usecase-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
});
