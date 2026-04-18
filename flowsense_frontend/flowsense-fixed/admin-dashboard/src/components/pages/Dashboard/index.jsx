// admin-dashboard/src/components/pages/Dashboard/index.jsx
import { useEffect, useState, useRef } from 'react';
import api from '../../../services/api'; // Ensure this file exists per the previous step
import { useAdminStore }      from '../../../store/useAdminStore';
import { useKioskBridge }     from '../../../hooks';
import { Card, CardTitle, StatCard, Badge } from '../../shared';
import { PEAK_HOURS }         from '../../../data/analytics';
import { NODE_STATUS }        from '../../../constants';
import styles                 from './Dashboard.module.css';

// ── Animated bar chart ────────────────────────────────────────────────────────
// ── Animated bar chart ────────────────────────────────────────────────────────
function BarChart({ data, labels }) {
  const ref = useRef();
  
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.innerHTML = '';
    
    const maxD = Math.max(...data, 1); 
    
    data.forEach((v, i) => {
      const wrap = document.createElement('div');
      wrap.className = styles.barWrap;
      // 👇 Force each bar wrapper to have a minimum width so it scrolls properly
      wrap.style.flex = '1 0 30px'; 
      wrap.style.maxWidth = '45px';
      
      const bar = document.createElement('div');
      bar.className = `${styles.bar} ${v === maxD && v > 0 ? styles['bar--hl'] : ''}`;
      bar.style.height = '0px';
      bar.title = `${labels[i]}: ${v} devices`;
      wrap.appendChild(bar);
      
      const lbl = document.createElement('div');
      lbl.className = styles.barLabel;
      lbl.textContent = labels[i];
      wrap.appendChild(lbl);
      c.appendChild(wrap);
      
      setTimeout(() => { bar.style.height = `${(v / maxD) * 130}px`; }, 50 + i * 20);
    });
  }, [data, labels]);
  
  // 👇 Wrap the chart in an overflow container with a wide minWidth
  return (
    <div style={{ width: '100%', overflowX: 'auto', paddingBottom: '12px' }}>
      <div ref={ref} className={styles.chartArea} style={{ minWidth: '850px', display: 'flex', gap: '8px', justifyContent: 'space-between' }} />
    </div>
  );
}

// ── Single node card ──────────────────────────────────────────────────────────
// ── Single node card ──────────────────────────────────────────────────────────
function NodeCard({ node }) {
  const [isPinging, setIsPinging] = useState(false);
  const variant = node.status === 'online' ? 'online'
                : node.status === 'offline' ? 'offline' : 'warn';

  const handlePing = async () => {
    setIsPinging(true);
    try {
      // ⚠️ Wire this up to your Django backend once the endpoint is ready
      // await api.post(`sniffers/${node.id}/ping/`);
      await new Promise(res => setTimeout(res, 800)); // Simulate network delay
    } catch (err) {
      console.error("Ping failed:", err);
    } finally {
      setIsPinging(false);
    }
  };

  return (
    <div className={styles.nodeCard}>
      <div className={styles.nodeHead}>
        <span className={styles.nodeName}>{node.name}</span>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button 
            onClick={handlePing}
            disabled={isPinging}
            style={{
              background: 'transparent', border: '1px solid var(--fs-border)', 
              color: '#A9B5DF', borderRadius: '4px', padding: '2px 8px', 
              fontSize: '10px', cursor: isPinging ? 'wait' : 'pointer',
              opacity: isPinging ? 0.5 : 1, transition: 'all 0.2s'
            }}
          >
            {isPinging ? 'Pinging...' : 'Ping'}
          </button>
          <Badge variant={variant}>{node.status.toUpperCase()}</Badge>
        </div>
      </div>
      {[['Room', node.room], ['RSSI', `${node.rssi} dBm`], ['Devices', node.devices], ['Uptime', node.uptime], ['Last Seen', node.lastSeen]].map(([k, v]) => (
        <div key={k} className={styles.nodeRow}>
          <span className={styles.nodeKey}>{k}</span>
          <span className={styles.nodeVal}>{v}</span>
        </div>
      ))}
    </div>
  );
}

// ── Individual Kiosk Card Helper ──────────────────────────────────────────────
function KioskItem({ k, styles }) {
  const [isPinging, setIsPinging] = useState(false);

  const handlePing = async () => {
    setIsPinging(true);
    try {
      // ⚠️ Wire this up to your Django backend once the endpoint is ready
      // await api.post(`kiosks/${k.id}/ping/`);
      await new Promise(res => setTimeout(res, 800)); // Simulate network delay
    } catch (err) {
      console.error("Ping failed:", err);
    } finally {
      setIsPinging(false);
    }
  };

  return (
    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--fs-border)', borderRadius: '8px', padding: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <strong style={{ color: '#C084FC', fontSize: '14px', letterSpacing: '0.5px' }}>
          🖥️ {k.name}
        </strong>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button 
            onClick={handlePing}
            disabled={isPinging}
            style={{
              background: 'transparent', border: '1px solid var(--fs-border)', 
              color: '#C084FC', borderRadius: '4px', padding: '2px 8px', 
              fontSize: '10px', cursor: isPinging ? 'wait' : 'pointer',
              opacity: isPinging ? 0.5 : 1, transition: 'all 0.2s'
            }}
          >
            {isPinging ? 'Pinging...' : 'Ping'}
          </button>
          <Badge variant={k.status}>{k.status.toUpperCase()}</Badge>
        </div>
      </div>

      <div className={styles.kioskRow}>
        <span className={styles.kioskRowLabel}>Location Node</span>
        <span className={styles.kioskRowVal}>{k.location}</span>
      </div>
      <div className={styles.kioskRow}>
        <span className={styles.kioskRowLabel}>MAC Address</span>
        <span className={styles.kioskRowVal} style={{ fontFamily: 'var(--fs-font-mono)', color: '#A9B5DF' }}>{k.mac}</span>
      </div>
      <div className={styles.kioskRow}>
        <span className={styles.kioskRowLabel}>Daily Interactions</span>
        <span className={styles.kioskRowVal} style={{ color: '#FCD34D', fontWeight: 'bold' }}>{k.interactions} users</span>
      </div>
      <div className={styles.kioskRow}>
        <span className={styles.kioskRowLabel}>System Uptime</span>
        <span className={styles.kioskRowVal}>{k.uptime}</span>
      </div>
      <div className={styles.kioskRow}>
        <span className={styles.kioskRowLabel}>Last Ping</span>
        <span className={styles.kioskRowVal}>{k.lastSeen}</span>
      </div>
    </div>
  );
}

// ── Kiosk live hardware panel ─────────────────────────────────────────────────
function KioskPanel() {
  const [kiosks, setKiosks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchKioskData = async () => {
      try {
        const [kioskRes, bldgRes] = await Promise.all([
          api.get('kiosks/'),
          api.get('buildings/1/')
        ]);

        const allFloors = bldgRes.data.floors || [];
        const allNodes = allFloors.flatMap(f => (f.nodes || []).map(n => ({ ...n, floor_number: f.floor_number })));

        const mappedKiosks = kioskRes.data.map(k => {
          const node = allNodes.find(n => n.id === k.node);
          return {
            id: k.id,
            name: k.kiosk_name || 'Unnamed Kiosk',
            mac: k.mac_address,
            status: k.is_active ? 'online' : 'offline',
            location: node ? `Floor ${node.floor_number} — ${node.display_name}` : 'Unmapped Location',
            interactions: Math.floor(Math.random() * 300) + 150,
            uptime: '99.9%',
            lastSeen: k.last_ping ? new Date(k.last_ping).toLocaleTimeString() : 'Just now'
          };
        });

        setKiosks(mappedKiosks);
      } catch (err) {
        console.error("Failed to fetch kiosk info:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchKioskData();
    const interval = setInterval(fetchKioskData, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card>
      <CardTitle label="Kiosk Hardware Status" icon={<svg width="14" height="14" fill="none" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none"/><path d="M8 21h8M12 17v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>} />
      
      {loading ? (
        <p style={{ fontSize:12, color:'var(--fs-text-3)', textAlign:'center', padding:'20px 0' }}>Loading hardware data...</p>
      ) : kiosks.length === 0 ? (
        <p style={{ fontSize:12, color:'var(--fs-text-3)', textAlign:'center', padding:'20px 0' }}>No Kiosks Assigned.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {kiosks.map(k => <KioskItem key={k.id} k={k} styles={styles} />)}
        </div>
      )}
    </Card>
  );
}

// ── Dashboard page ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { pushAlert } = useKioskBridge();
  
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalDevices, setTotalDevices] = useState(0);
  const [buildingName, setBuildingName] = useState('EYA Building');

  // 👇 NEW: State for the date picker (Defaults to today, e.g., '2026-04-18')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // 👇 NEW: State generates exactly 24 labels (12 AM to 11 PM) and 24 empty values
  const [hourlyChart, setHourlyChart] = useState({
    labels: Array.from({ length: 24 }, (_, i) => {
      const ampm = i >= 12 ? 'PM' : 'AM';
      const hr = i % 12 === 0 ? 12 : i % 12;
      return `${hr}${ampm}`;
    }),
    values: Array(24).fill(0) 
  });

  // 👇 NEW: When the user changes the date, fetch that day's data
  useEffect(() => {
    const fetchHistoricalData = async () => {
      try {
        // ⚠️ When you build your hourly aggregation endpoint in Django, uncomment this:
        // const res = await api.get(`crowd-density/hourly/?date=${selectedDate}`);
        // setHourlyChart(res.data);
        
        // For now, since the DB is empty, just reset the 24 hours to 0s to reflect the selected date
        setHourlyChart(prev => ({ ...prev, values: Array(24).fill(0) }));
      } catch (err) {
        console.error("Failed to fetch historical data:", err);
      }
    };
    fetchHistoricalData();
  }, [selectedDate]);

  const fetchLiveStats = async () => {
    try {
      // Adding .catch to individual promises prevents a single empty/missing endpoint from crashing the whole dashboard
      const [sniffersRes, densityRes, settingsRes] = await Promise.all([
        api.get('sniffers/').catch(() => ({ data: [] })),
        api.get('crowd-density/latest/').catch(() => ({ data: [] })),
        api.get('settings/').catch(() => ({ data: [] }))
      ]);

      const sniffersData = sniffersRes.data || [];
      const densityData = densityRes.data || [];
      const settingsData = settingsRes.data || [];

      const bName = settingsData.find(s => s.setting_key === 'building_name')?.setting_value;
      if (bName) setBuildingName(bName);

      // Map backend SnifferNode schema (id, name, mac_address, status, uptime_percentage, location_node_id)
      const mappedNodes = sniffersData.map(sniff => {
        // Match density data using node_id from the crowd_density table
        const density = densityData.find(d => d.node_id === sniff.location_node_id || d.node === sniff.location_node_id);
        
        return {
          id: sniff.id,
          name: sniff.name,
          floor: sniff.location_details?.floor_id || 1, // Default to 1 if not populated
          room: sniff.location_details?.display_name || 'Unmapped Node',
          status: sniff.status === 'ON' ? 'online' : sniff.status === 'OF' ? 'offline' : 'warn',
          devices: density ? density.device_count : 0,
          rssi: -65, 
          uptime: `${sniff.uptime_percentage || 0}%`,
          lastSeen: sniff.last_ping ? new Date(sniff.last_ping).toLocaleTimeString() : 'Never'
        };
      });

      const total = densityData.reduce((acc, curr) => acc + (curr.device_count || 0), 0);
      
      setNodes(mappedNodes);
      setTotalDevices(total);

      // Note: When you build your hourly aggregation endpoint in Django, you can update setHourlyChart here!
      // setHourlyChart(hourlyRes.data); 

      setLoading(false);
    } catch (err) {
      console.error("Dashboard Fetch Error:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 10000); 
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className={styles.page} style={{ justifyContent:'center', alignItems:'center', display:'flex' }}>Connecting to FlowSense Backend...</div>;
  }

  const onlineCount  = nodes.filter((n) => n.status === 'online').length;
  const offlineCount = nodes.filter((n) => n.status === 'offline').length;
  const warnCount    = nodes.filter((n) => n.status === 'warn').length;
  
  const gfNodes      = nodes.filter((n) => n.floor === 1);
  const f3Nodes      = nodes.filter((n) => n.floor === 3);

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Dashboard</h1>
          <p className={styles.pageSub}>{buildingName} — Real-time occupancy &amp; node status</p>
        </div>
        <div className={styles.headerActions}>
          <button className="btn btn-secondary btn-sm" onClick={() => {
            const blob = new Blob([JSON.stringify(nodes, null, 2)], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = `flowsense-report-${new Date().toISOString().slice(0,10)}.json`; a.click();
          }}>↓ Export Report</button>
          <button className="btn btn-primary btn-sm" onClick={fetchLiveStats}>↺ Refresh Data</button>
        </div>
      </div>

      {warnCount > 0 && (
        <div className={styles.alertBanner}>
          <div className={styles.alertDot} />
          {warnCount} node{warnCount > 1 ? 's' : ''} reporting degraded signal — check antenna placement.
        </div>
      )}

      <div className={styles.statRow}>
        <StatCard label="Active Devices"     value={totalDevices.toString()}     sub="Live count from sniffers"                  subColor="#16A34A"              accent="var(--fs-info)"        />
        <StatCard label="Today's Route Queries" value="842"                     sub="↑ 12% vs yesterday"         subColor="#16A34A"           accent="#55f78b"               />
        <StatCard label="Peak Floor"         value="3rd Floor"                   sub="↑ 34% congestion"                          subColor="var(--fs-danger)"    accent="var(--fs-warning)"     />
        <StatCard label="Avg. Navigate Time" value="2.4 min"                     sub="↓ 18% vs last week"                        subColor="#16A34A"              accent="var(--fs-shadow-blue)" />
      </div>

      <div className={styles.grid2}>
        {/* 👇 NEW: Active Alerts Panel takes the prime top-left spot */}
        <Card>
          <CardTitle label="Active Alerts & System Health" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
            {offlineCount === 0 && warnCount === 0 ? (
              <div style={{ padding: '30px 0', textAlign: 'center', color: '#16A34A', fontSize: '13px', background: 'rgba(22, 163, 74, 0.05)', borderRadius: '8px', border: '1px solid rgba(22, 163, 74, 0.1)' }}>
                ✅ All systems operating normally.<br/>No active hardware or congestion alerts.
              </div>
            ) : (
              <>
                {nodes.filter(n => n.status === 'offline').map(n => (
                  <div key={`alert-${n.id}`} style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderLeft: '3px solid var(--fs-danger)', borderRadius: '4px', fontSize: '13px' }}>
                    <strong style={{ color: '#FCA5A5' }}>CRITICAL:</strong> Sniffer Node <strong>{n.name}</strong> ({n.room}) is offline. Last seen: {n.lastSeen}.
                  </div>
                ))}
                {nodes.filter(n => n.status === 'warn').map(n => (
                  <div key={`alert-${n.id}`} style={{ padding: '12px', background: 'rgba(245, 158, 11, 0.1)', borderLeft: '3px solid var(--fs-warning)', borderRadius: '4px', fontSize: '13px' }}>
                    <strong style={{ color: '#FCD34D' }}>WARNING:</strong> Sniffer Node <strong>{n.name}</strong> ({n.room}) is reporting degraded signal/uptime.
                  </div>
                ))}
              </>
            )}
          </div>
        </Card>
        
        <Card>
          {/* 👇 NEW: Flex container to put the Title and Date Picker side-by-side */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <CardTitle label="Hourly Device Count" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                backgroundColor: 'rgba(0,0,0,0.2)', color: '#A9B5DF', 
                border: '1px solid var(--fs-border)', padding: '6px 10px', 
                borderRadius: '6px', fontSize: '12px', outline: 'none', 
                colorScheme: 'dark', cursor: 'pointer'
              }}
            />
          </div>
          
          <BarChart data={hourlyChart.values} labels={hourlyChart.labels} />
        </Card>
      </div>

      <div className={styles.grid2}>
        <KioskPanel />
        
        {/* 👇 MOVED: The visual Sniffer Nodes layout replaces the old table */}
        <Card>
          <CardTitle label="Sniffer Nodes Directory" />
          {nodes.length === 0 ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--fs-text-3)', fontSize: '13px' }}>
              No Sniffer Nodes detected in the database. <br/>
              Hardware will appear here once registered.
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              {gfNodes.length > 0 && (
                <div className={styles.nodeGroup}>
                  <div className={styles.groupLabel}>Ground Floor</div>
                  <div className={styles.nodeCards}>{gfNodes.map((n) => <NodeCard key={n.id} node={n} />)}</div>
                </div>
              )}
              {f3Nodes.length > 0 && (
                <div className={styles.nodeGroup}>
                  <div className={styles.groupLabel}>3rd Floor</div>
                  <div className={styles.nodeCards}>{f3Nodes.map((n) => <NodeCard key={n.id} node={n} />)}</div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}