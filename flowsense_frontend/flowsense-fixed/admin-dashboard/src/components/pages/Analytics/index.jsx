// admin-dashboard/src/components/pages/Analytics/index.jsx
import { useState, useEffect, useRef, Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Text } from '@react-three/drei';
import * as THREE from 'three';
import api from '../../../services/api';
import { Card, CardTitle, StatCard, ProgBar } from '../../shared';
import styles from './Analytics.module.css';

// ── 3D Heatmap Assets ─────────────────────────────────────────────────────────

// Helper to load the building and make it look like a sleek "dark mode" canvas
// Helper to load the building and apply a high-tech blueprint style
// 👇 NEW: Pass 'scale' as a prop
function HeatmapModel({ url, scale = 1 }) {
  const { scene } = useGLTF(url);
  
  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((child) => {
      if (child.isMesh) {
        child.material = new THREE.MeshStandardMaterial({
          color: '#334155',
          metalness: 0.2,
          roughness: 0.8,
          transparent: true,
          opacity: 0.45 
        });

        const edges = new THREE.EdgesGeometry(child.geometry, 15); 
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: '#94A3B8', transparent: true, opacity: 0.35 })
        );
        child.add(line);
      }
    });
    return clone;
  }, [scene]);

  // 👇 NEW: Apply the scale to the primitive
  return <primitive object={clonedScene} scale={scale} />;
}

function Heatmap3D({ floorData, nodeSums, maxCount }) {
  if (!floorData) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--fs-text-3)' }}>Loading map data...</div>;
  }

  // 👇 NEW: The Master Scale Multiplier. 
  // Change this to 0.5 for half-size, 0.25 for quarter-size, or 2.0 to double it!
  const MODEL_SCALE = 0.25; 

  const rawModelUrl = floorData.model_file;
  const modelUrl = rawModelUrl ? (rawModelUrl.startsWith('http') ? rawModelUrl : `http://127.0.0.1:8000${rawModelUrl}`) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, position: 'relative' }}>
      <div style={{ position: 'relative', height: '380px', width: '100%', background: 'radial-gradient(circle, #2d2e40 0%, #111116 100%)', borderRadius: '8px', overflow: 'hidden' }}>
        <Canvas camera={{ position: [35, 45, 35], fov: 45 }}>
          <ambientLight intensity={0.8} />
          <pointLight position={[10, 15, 10]} intensity={1.5} color="#A9B5DF" />
          
          <Suspense fallback={<Text position={[0,0,0]} color="#A9B5DF" fontSize={0.5}>Loading 3D Map...</Text>}>
            
            {/* 👇 Pass the scale down to the model */}
            {modelUrl ? <HeatmapModel url={modelUrl} scale={MODEL_SCALE} /> : <Text position={[0,0,0]} color="#EF4444" fontSize={0.4}>No 3D Model found</Text>}

            {/* Render Glowing Heat Overlays */}
            {floorData.nodes?.map(node => {
              const visits = nodeSums[node.id] || 0;
              if (visits === 0) return null; 

              const pct = maxCount > 0 ? visits / maxCount : 0;
              
              let color = '#3B82F6';      
              let sphereScale = 0.8 + (pct * 2); 
              if (pct > 0.4) color = '#FCD34D'; 
              if (pct > 0.75) color = '#EF4444'; 

              // 👇 Multiply the database X, Y, and Z by the MODEL_SCALE so they shrink too!
              // Also scale the sphere size so the blobs don't look massive on a tiny building
              return (
                <mesh 
                  key={node.id} 
                  position={[
                    parseFloat(node.x_pos) * MODEL_SCALE, 
                    (parseFloat(node.y_pos) + 0.3) * MODEL_SCALE, 
                    parseFloat(node.z_pos) * MODEL_SCALE
                  ]}
                >
                  <sphereGeometry args={[sphereScale * MODEL_SCALE, 32, 32]} />
                  <meshBasicMaterial color={color} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
                </mesh>
              );
            })}
          </Suspense>
          <OrbitControls enableDamping dampingFactor={0.05} maxDistance={250} minDistance={2} zoomSpeed={1.5} />
          <gridHelper args={[150, 150, '#334155', '#1e293b']} position={[0, -0.5, 0]} />
        </Canvas>

        {/* Floating Legend */}
        <div style={{ position: 'absolute', bottom: 16, left: 16, background: 'rgba(15,15,19,0.85)', padding: '8px 12px', borderRadius: '8px', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 1.5, color: 'var(--fs-text-3)', textTransform: 'uppercase', marginBottom: 6 }}>Density Overlay</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 9, color: 'var(--fs-text-3)' }}>Low</span>
            <div style={{ width: 80, height: 6, borderRadius: 3, background: 'linear-gradient(90deg, #3B82F6, #FCD34D, #EF4444)' }} />
            <span style={{ fontSize: 9, color: 'var(--fs-text-3)' }}>High</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Peak hours bar chart ──────────────────────────────────────────────────────
function PeakChart({ chartData }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current;
    if (!c || !chartData.values.length) return;
    c.innerHTML = '';
    const maxD = Math.max(...chartData.values) || 1; 
    
    chartData.values.forEach((v, i) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;';
      const bar = document.createElement('div');
      bar.style.cssText = `width:100%;border-radius:4px 4px 0 0;background:${v === maxD && v > 0 ? 'var(--fs-indigo)' : 'var(--fs-lavender)'};height:0px;transition:height 0.6s cubic-bezier(.4,0,.2,1);cursor:pointer;`;
      bar.title = `${chartData.labels[i]}: ${v} devices`;
      wrap.appendChild(bar);
      const lbl = document.createElement('div');
      lbl.style.cssText = 'font-size:9px;color:var(--fs-text-3);font-weight:600;';
      lbl.textContent = chartData.labels[i];
      wrap.appendChild(lbl);
      c.appendChild(wrap);
      setTimeout(() => { bar.style.height = `${(v / maxD) * 110}px`; }, 50 + i * 40);
    });
  }, [chartData]);
  return <div ref={ref} style={{ height:140, background:'var(--fs-surface)', borderRadius:8, display:'flex', alignItems:'flex-end', gap:6, padding:'12px 10px 0', overflow:'hidden' }} />;
}

// ── Analytics page ────────────────────────────────────────────────────────────
export default function Analytics() {
  const [loading, setLoading] = useState(true);
  
  // States
  const [allFloors, setAllFloors] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState(null);
  
  const [nodeSums, setNodeSums] = useState({});
  const [maxNodeVisits, setMaxNodeVisits] = useState(1);
  const [mostVisited, setMostVisited] = useState([]);
  const [peakHoursData, setPeakHoursData] = useState({ labels: [], values: [] });
  const [totalVisits, setTotalVisits] = useState(0);
  const [buildingName, setBuildingName] = useState('EYA Building');

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      // Fetch everything, including the Building map so we have Floor Models and Node coordinates
      const [nodesRes, densityRes, settingsRes, bldgRes] = await Promise.all([
        api.get('nodes/').catch(() => ({ data: [] })),
        api.get('crowd-density/').catch(() => ({ data: [] })),
        api.get('settings/').catch(() => ({ data: [] })),
        api.get('buildings/1/').catch(() => ({ data: { floors: [] } }))
      ]);

      const bName = settingsRes.data.find(s => s.setting_key === 'building_name')?.setting_value;
      if (bName) setBuildingName(bName);

      // Load Map Data
      const floors = bldgRes.data.floors || [];
      setAllFloors(floors);
      if (floors.length > 0 && !selectedFloor) {
        setSelectedFloor(floors[0]);
      }

      const allNodes = nodesRes.data;
      const allHistory = densityRes.data;

      // 1. Calculate Peak Hours (Rolling 10-hour window)
      const hourCounts = {};
      const now = new Date();
      const cutoffTime = new Date(now.getTime() - 9 * 60 * 60 * 1000); 

      for (let i = 9; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(now.getHours() - i);
        const hr = d.getHours();
        const ampm = hr >= 12 ? 'p' : 'a';
        const displayHr = hr % 12 === 0 ? 12 : hr % 12;
        hourCounts[`${displayHr}${ampm}`] = 0;
      }
      
      let total = 0;
      const sums = {};

      allHistory.forEach(record => {
        const date = new Date(record.timestamp);
        total += record.device_count; 
        
        // Accumulate data for the 3D Heatmap
        sums[record.node] = (sums[record.node] || 0) + record.device_count;
        
        if (date >= cutoffTime) {
          const hr = date.getHours();
          const ampm = hr >= 12 ? 'p' : 'a';
          const displayHr = hr % 12 === 0 ? 12 : hr % 12;
          const hourLabel = `${displayHr}${ampm}`;

          if (hourCounts[hourLabel] !== undefined) {
            hourCounts[hourLabel] += record.device_count;
          }
        }
      });

      setTotalVisits(total);
      setNodeSums(sums);
      
      const maxCount = Math.max(...Object.values(sums), 1);
      setMaxNodeVisits(maxCount);

      setPeakHoursData({
        labels: Object.keys(hourCounts),
        values: Object.values(hourCounts)
      });

      // 2. Calculate Most Visited Areas
      const rankedNodes = Object.keys(sums).map(nodeId => {
        const nodeInfo = allNodes.find(n => n.id === parseInt(nodeId));
        const visits = sums[nodeId];
        const pct = (visits / maxCount) * 100;
        
        return {
          name: nodeInfo?.display_name || `Node ${nodeId}`,
          visits: visits,
          pct: pct,
          color: pct > 80 ? 'var(--fs-danger)' : pct > 50 ? 'var(--fs-warning)' : 'var(--fs-info)'
        };
      }).sort((a, b) => b.visits - a.visits).slice(0, 5);

      setMostVisited(rankedNodes);
    } catch (err) {
      console.error("Error fetching analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) return <div className={styles.page} style={{ display:'flex', justifyContent:'center', alignItems:'center' }}>Calculating Analytics...</div>;

  return (
    <div className={styles.page}>
      {/* 👇 NEW: Sleek scrollbar styling for desktop users */}
      <style>{`
        .analytics-scroll::-webkit-scrollbar { height: 5px; }
        .analytics-scroll::-webkit-scrollbar-track { background: transparent; }
        .analytics-scroll::-webkit-scrollbar-thumb { background: rgba(136, 146, 200, 0.4); border-radius: 4px; }
        .analytics-scroll::-webkit-scrollbar-thumb:hover { background: rgba(136, 146, 200, 0.8); }
      `}</style>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Analytics</h1>
          <p className={styles.pageSub}>Crowd flow heatmaps and predictive insights — {buildingName}</p>
        </div>
        <div className={styles.headerActions}>
          <button className="btn btn-secondary btn-sm">Today ▾</button>
          <button className="btn btn-secondary btn-sm" onClick={fetchAnalytics}>↺ Refresh</button>
          <button className="btn btn-primary btn-sm" onClick={() => {
            const rows = [['Location','Visits','Load %']].concat(
              mostVisited.map((r) => [r.name, r.visits, r.pct.toFixed(1)])
            );
            const csv = rows.map((r) => r.join(',')).join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = `flowsense-analytics-${new Date().toISOString().slice(0,10)}.csv`; a.click();
          }}>Generate Report</button>
        </div>
      </div>

      <div className={styles.statsStrip}>
        <StatCard label="Total Visits" value={totalVisits.toString()} sub="↑ 8% vs prev. day" subColor="#16A34A" />
        <StatCard label="Busiest Hour" value="10:00" sub="Peak congestion recorded" subColor="var(--fs-text-3)" />
        <StatCard label="Avg Retrieval Time" value="1.4s" sub="Map init + Route calc" subColor="#A855F7" />
        <StatCard label="Congestion Events" value="2" sub="Reroutes triggered" subColor="var(--fs-danger)" />
        <StatCard label="Unique Devices" value="128" sub="Estimated MAC addresses" subColor="var(--fs-text-3)" />
      </div>

      <div className={styles.layout}>
        <Card style={{ display:'flex', flexDirection:'column', padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <CardTitle label="Crowd Density — 3D Overlay" style={{ margin: 0 }} />
            
            {/* 👇 THE FIX: Added the scroll class, removed scrollbarWidth:'none', and added flexShrink:0 to the buttons */}
            <div className="analytics-scroll" style={{ display: 'flex', gap: '8px', overflowX: 'auto', maxWidth: '350px', paddingBottom: '6px' }}>
              {allFloors.map((f) => (
                <button 
                  key={f.id} 
                  className={`btn btn-sm ${selectedFloor?.id === f.id ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ 
                    flexShrink: 0, /* 👈 Prevents the buttons from squishing */
                    whiteSpace: 'nowrap', padding: '4px 12px', fontSize: '11px', borderRadius: '16px' 
                  }}
                  onClick={() => setSelectedFloor(f)}
                >
                  Floor {f.floor_number}
                </button>
              ))}
            </div>
          </div>
          
          <Heatmap3D floorData={selectedFloor} nodeSums={nodeSums} maxCount={maxNodeVisits} />
        </Card>

        <div className={styles.rightCol}>
          <Card><CardTitle label="Peak Hours" /><PeakChart chartData={peakHoursData} /></Card>
          <Card>
            <CardTitle label="Most Visited Areas" />
            <table className={styles.dataTable}>
              <thead><tr><th style={{textAlign:'left'}}>Location</th><th style={{textAlign:'left'}}>Visits</th><th style={{textAlign:'left'}}>Load</th></tr></thead>
              <tbody>
                {mostVisited.length > 0 ? mostVisited.map((r) => (
                  <tr key={r.name}>
                    <td style={{ fontWeight:600 }}>{r.name}</td>
                    <td style={{ fontFamily:'monospace', fontSize:11 }}>{r.visits}</td>
                    <td><ProgBar pct={r.pct} color={r.color} /></td>
                  </tr>
                )) : <tr><td colSpan="3" style={{textAlign:'center', color:'var(--fs-text-3)', padding:20}}>No historical data recorded yet.</td></tr>}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  );
}