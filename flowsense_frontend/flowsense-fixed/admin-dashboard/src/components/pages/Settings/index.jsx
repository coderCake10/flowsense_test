// admin-dashboard/src/components/pages/Settings/index.jsx
import { useState, useCallback, useEffect } from 'react';
import { useAdminStore }  from '../../../store/useAdminStore';
import { useKioskBridge } from '../../../hooks';
import { Card, CardTitle } from '../../shared';
import api from '../../../services/api'; // The axios helper we made earlier
import styles from './Settings.module.css';

const TABS = ['General','Navigation','Kiosk Bridge','Notifications','Account'];

function Toggle({ on, onToggle }) {
  return (
    <button 
      type="button" 
      className={`${styles.toggle} ${on ? styles['toggle--on'] : styles['toggle--off']}`}
      onClick={onToggle} 
      aria-pressed={on} 
    />
  );
}

function ToggleRow({ label, sub, on, onToggle }) {
  return (
    <div className={styles.toggleWrap}>
      <div>
        <div className={styles.toggleLabel}>{label}</div>
        {sub && <div className={styles.toggleSub}>{sub}</div>}
      </div>
      <Toggle on={on} onToggle={onToggle} />
    </div>
  );
}

function InputRow({ label, value, onChange, type = 'text', disabled = false }) {
  return (
    <div className={styles.inputGroup}>
      <label className={styles.inputLabel}>{label}</label>
      <input 
        value={value} 
        onChange={(e) => onChange(e.target.value)} 
        type={type} 
        className={styles.inputField} 
        disabled={disabled}
      />
    </div>
  );
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('General');
  const [loading, setLoading] = useState(true);
  
  const settings      = useAdminStore((s) => s.settings);
  const toggleSetting = useAdminStore((s) => s.toggleSetting);
  const kioskState    = useAdminStore((s) => s.kioskState);
  const { pushAlert } = useKioskBridge();
  const connected = kioskState !== null;
  const setBuildingName = useAdminStore((s) => s.setBuildingName);

  // ── Form State ─────────────────────────────────────────────────────────────
  const [buildingInfo, setBuildingInfo] = useState({
    name: 'EYA Building', institution: 'Angeles University Foundation',
    floors: '6', kioskUnits: '1', kioskPort: '3000', adminPort: '3001',
  });
  const [thresholds, setThresholds] = useState({
    highCongestion: '75', rerouteDensity: '85', idleTimeout: '60', pollInterval: '30000',
  });
  const [apiConfig, setApiConfig] = useState({
    apiUrl: 'http://localhost:8000', wsUrl: 'ws://localhost:8000/ws', pollInterval: '30000',
  });
  const [notifRules, setNotifRules] = useState({
    nodeOffline: true, highCongestion: true, kioskDisconnected: true,
    dailyAnalytics: true, rerouteTriggered: true,
  });
  
  // Account State
  const [adminUser, setAdminUser] = useState({ id: null, username: '', first_name: '', last_name: '', email: '' });
  const [saveMsg, setSaveMsg] = useState('');

  const showSaved = useCallback((label, isError = false) => {
    setSaveMsg((isError ? '❌ Error saving ' : '✓ ') + label);
    setTimeout(() => setSaveMsg(''), 3000);
  }, []);

  // ── Database Fetching ──────────────────────────────────────────────────────
  useEffect(() => {
    const fetchAllSettings = async () => {
      try {
        const [settingsRes, usersRes] = await Promise.all([
          api.get('settings/'),
          api.get('users/1/').catch(() => null) 
        ]);

        const dbSettings = settingsRes.data;
        
        // Helper to find a setting value safely
        const getVal = (key, fallback) => {
          const item = dbSettings.find(s => s.setting_key === key);
          return item ? item.setting_value : fallback;
        };

        // 1. Populate Building Info from DB
        setBuildingInfo({
          name: getVal('building_name', 'EYA Building'),
          institution: getVal('institution', 'Angeles University Foundation'),
          floors: getVal('total_floors', '6'),
          kioskUnits: getVal('kiosk_units', '1'),
          kioskPort: getVal('kiosk_port', '3000'),
          adminPort: getVal('admin_port', '3001'),
        });

        // 2. Populate API Config from DB
        setApiConfig({
          apiUrl: getVal('backend_api_url', 'http://localhost:8000'),
          wsUrl: getVal('websocket_url', 'ws://localhost:8000/ws'),
          pollInterval: getVal('bridge_poll_interval_ms', '30000'),
        });

        // 3. Populate Thresholds from DB
        setThresholds({
          highCongestion: getVal('high_congestion_threshold', '75'),
          rerouteDensity: getVal('reroute_trigger_density', '85'),
          idleTimeout: getVal('idle_timeout', '60'),
          pollInterval: getVal('polling_interval_ms', '30000'),
        });

        // 4. Populate Account if exists
        if (usersRes?.data) {
          setAdminUser(usersRes.data);
        }

        setLoading(false);
      } catch (error) {
        console.error("Failed to load settings:", error);
        setLoading(false);
      }
    };

    fetchAllSettings();
  }, []);

  // ── Database Saving Logic ──────────────────────────────────────────────────
  const handleSaveToDB = async (payload, label) => {
    try {
      // Loop through the payload and POST/PUT to Django
      for (const [key, value] of Object.entries(payload)) {
        try {
          // Try to update existing setting
          await api.put(`settings/${key}/`, { setting_key: key, setting_value: String(value) });
        } catch (err) {
          if (err.response?.status === 404) {
            // If it doesn't exist yet (404), create it
            await api.post(`settings/`, { setting_key: key, setting_value: String(value) });
          }
        }
      }
      showSaved(label);
    } catch (error) {
      console.error("Save error:", error);
      showSaved(label, true);
    }
  };

  const handleSaveThresholds = () => {
    handleSaveToDB({
      'high_congestion_threshold': thresholds.highCongestion,
      'reroute_trigger_density': thresholds.rerouteDensity,
      'idle_timeout': thresholds.idleTimeout,
      'polling_interval_ms': thresholds.pollInterval
    }, 'Thresholds');
  };

  const handleSaveAccount = async () => {
    if (!adminUser.id) return showSaved('Account (User missing)', true);
    try {
      await api.patch(`users/${adminUser.id}/`, adminUser);
      showSaved('Account profile');
    } catch (error) {
      showSaved('Account profile', true);
    }
  };

  const handleSaveBuildingInfo = async () => {
    // Await the database save first
    await handleSaveToDB({
      'building_name': buildingInfo.name,
      'institution': buildingInfo.institution,
      'total_floors': buildingInfo.floors,
      'kiosk_units': buildingInfo.kioskUnits,
      'kiosk_port': buildingInfo.kioskPort,
      'admin_port': buildingInfo.adminPort
    }, 'Building info');
    
    // Instantly update the global UI state so the TopBar changes immediately!
    setBuildingName(buildingInfo.name);
  };

  const handleSaveApiConfig = () => {
    handleSaveToDB({
      'backend_api_url': apiConfig.apiUrl,
      'websocket_url': apiConfig.wsUrl,
      'bridge_poll_interval_ms': apiConfig.pollInterval
    }, 'API config');
  };

  if (loading) return <div className={styles.page}>Loading configurations...</div>;

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Settings</h1>
      <p className={styles.pageSub}>Manage system configuration, kiosk behaviour, and notifications.</p>

      <div className={styles.tabBar}>
        {TABS.map((t) => (
          <button key={t} className={`${styles.tabItem} ${activeTab === t ? styles['tabItem--active'] : ''}`} onClick={() => setActiveTab(t)}>{t}</button>
        ))}
      </div>

      {/* ── General ── */}
      {activeTab === 'General' && (
        <div className={styles.grid2}>
          <Card>
            <CardTitle label="Building Info" />
            {[
              ['Building Name',  'name'],['Institution', 'institution'],
              ['Total Floors',   'floors'],['Kiosk Units','kioskUnits'],
              ['Kiosk Port',     'kioskPort'],['Admin Port','adminPort'],
            ].map(([label, key]) => (
              <InputRow key={key} label={label} value={buildingInfo[key]}
                onChange={(v) => setBuildingInfo((p) => ({ ...p, [key]: v }))} />
            ))}
            {saveMsg.includes('Building') && <p style={{ fontSize:11, color:'var(--fs-success)', marginBottom:6 }}>{saveMsg}</p>}
            <button className="btn btn-primary" style={{ width:'100%', marginTop:4 }} onClick={handleSaveBuildingInfo}>Save Building Info</button>
          </Card>
          <Card>
            <CardTitle label="Display Preferences" />
            <ToggleRow label="Email Reports"  sub="Send daily summary to admin email"            on={settings.emailReports}  onToggle={() => toggleSetting('emailReports')}  />
            <ToggleRow label="Sound Alerts"   sub="Play audio on critical congestion events"     on={settings.soundAlerts}   onToggle={() => toggleSetting('soundAlerts')}   />
            <ToggleRow label="Dark Mode"      sub="Enable dark theme across admin dashboard"     on={settings.darkMode}      onToggle={() => toggleSetting('darkMode')}      />
          </Card>
        </div>
      )}

      {/* ── Navigation ── */}
      {activeTab === 'Navigation' && (
        <div className={styles.grid2}>
          <Card>
            <CardTitle label="Pathfinding" />
            <ToggleRow label="Predictive Mode"   sub="Use Meta Prophet forecasts to pre-route users"              on={settings.predictiveMode}   onToggle={() => toggleSetting('predictiveMode')}   />
            <ToggleRow label="Auto Reroute"      sub="Automatically reroute when congestion exceeds threshold"    on={settings.autoReroute}      onToggle={() => toggleSetting('autoReroute')}      />
            <ToggleRow label="Congestion Alerts" sub="Show admin alerts when crowd levels hit high"               on={settings.congestionAlerts} onToggle={() => toggleSetting('congestionAlerts')} />
          </Card>
          <Card>
            <CardTitle label="Thresholds" />
            {[
              ['High Congestion Threshold (%)', 'highCongestion'],
              ['Reroute Trigger Density (%)',   'rerouteDensity'],
              ['Idle Timeout (seconds)',        'idleTimeout'],
              ['Polling Interval (ms)',         'pollInterval'],
            ].map(([label, key]) => (
              <InputRow key={key} label={label} type="number" value={thresholds[key]}
                onChange={(v) => setThresholds((p) => ({ ...p, [key]: v }))} />
            ))}
            {saveMsg.includes('Threshold') && <p style={{ fontSize:11, color: saveMsg.includes('Error') ? 'var(--fs-danger)' : 'var(--fs-success)', marginBottom:6 }}>{saveMsg}</p>}
            <button className="btn btn-primary" style={{ width:'100%' }} onClick={handleSaveThresholds}>Save Thresholds</button>
          </Card>
        </div>
      )}

      {/* ── Kiosk Bridge ── */}
      {activeTab === 'Kiosk Bridge' && (
        <div className={styles.grid2}>
          <Card>
            <CardTitle label="Connection Status" />
            <div className={styles.bridgeStatus}>
              <div className={styles.bridgeDot} style={{ background: connected ? 'var(--fs-success)' : 'var(--fs-danger)', boxShadow: connected ? '0 0 6px var(--fs-success)' : 'none' }} />
              <div>
                <div style={{ fontSize:13, fontWeight:600 }}>{connected ? 'Kiosk Connected' : 'Kiosk Offline'}</div>
                <div style={{ fontSize:11, color:'var(--fs-text-3)', marginTop:2 }}>
                  {connected ? `Screen: ${kioskState?.screen} · Navigating: ${kioskState?.navigating ? 'Yes' : 'No'}` : 'Open the kiosk app in the same browser to connect.'}
                </div>
              </div>
            </div>
            <p style={{ fontSize:12, color:'var(--fs-text-3)', marginBottom:12, lineHeight:1.6 }}>
              Both apps communicate via the browser's <code>BroadcastChannel</code> API — open kiosk (port 3000) and admin (port 3001) in the same browser. 
            </p>
            <button className="btn btn-secondary" style={{ width:'100%' }} onClick={() => pushAlert('⚠️ Test alert from Admin Dashboard')}>Send Test Alert to Kiosk</button>
          </Card>
          <Card>
            <CardTitle label="API Configuration" />
            {[
              ['Backend API URL',   'apiUrl'],
              ['WebSocket URL',     'wsUrl'],
              ['Poll Interval (ms)','pollInterval'],
            ].map(([label, key]) => (
              <InputRow key={key} label={label} value={apiConfig[key]}
                onChange={(v) => setApiConfig((p) => ({ ...p, [key]: v }))} />
            ))}
            {saveMsg.includes('API') && <p style={{ fontSize:11, color:'var(--fs-success)', marginBottom:6 }}>{saveMsg}</p>}
            <button className="btn btn-primary" style={{ width:'100%' }} onClick={handleSaveApiConfig}>Save API Config</button>
          </Card>
        </div>
      )}

      {/* ── Notifications ── */}
      {activeTab === 'Notifications' && (
        <Card style={{ maxWidth: 560 }}>
          <CardTitle label="Alert Rules" />
          {[
            ['Node goes offline',     'nodeOffline',      'Get notified when a sniffer node disconnects'],
            ['High congestion event', 'highCongestion',   'Alert when floor density exceeds threshold'],
            ['Kiosk disconnected',    'kioskDisconnected','Notify if kiosk loses connection for > 30s'],
            ['Daily analytics ready', 'dailyAnalytics',   'Summary email when daily report is generated'],
            ['Reroute triggered',     'rerouteTriggered', 'Log when A* pathfinding issues a reroute'],
          ].map(([label, key, sub]) => (
            <ToggleRow 
              key={key} 
              label={label} 
              sub={sub}
              on={notifRules[key]}
              onToggle={() => {
                const newValue = !notifRules[key];
                
                // 1. Instantly update the React UI so it feels snappy
                setNotifRules((p) => ({ ...p, [key]: newValue }));
                
                // 2. Quietly push to the Django database in the background
                api.put(`settings/notify_${key}/`, { 
                  setting_key: `notify_${key}`, 
                  setting_value: String(newValue) 
                }).catch((err) => {
                  // If it returns 404 (doesn't exist yet), create it with POST
                  if (err.response?.status === 404) {
                    api.post(`settings/`, { 
                      setting_key: `notify_${key}`, 
                      setting_value: String(newValue) 
                    });
                  } else {
                    // If it fails for another reason, revert the UI toggle and show an error
                    setNotifRules((p) => ({ ...p, [key]: !newValue }));
                    showSaved('setting', true); 
                  }
                });
              }} 
            />
          ))}
        </Card>
      )}

      {/* ── Account ── */}
      {activeTab === 'Account' && (
        <div className={styles.grid2}>
          <Card>
            <CardTitle label="Admin Account" />
            <InputRow label="Username" value={adminUser.username} disabled={true} onChange={() => {}} />
            <InputRow label="First Name" value={adminUser.first_name} onChange={(v) => setAdminUser((p) => ({ ...p, first_name: v }))} />
            <InputRow label="Last Name" value={adminUser.last_name} onChange={(v) => setAdminUser((p) => ({ ...p, last_name: v }))} />
            <InputRow label="Email" value={adminUser.email} type="email" onChange={(v) => setAdminUser((p) => ({ ...p, email: v }))} />
            
            {saveMsg.includes('Account profile') && <p style={{ fontSize:11, color: saveMsg.includes('Error') ? 'var(--fs-danger)' : 'var(--fs-success)', marginBottom:6 }}>{saveMsg}</p>}
            <button className="btn btn-primary" style={{ width:'100%' }} onClick={handleSaveAccount}>Update Profile</button>
          </Card>
          <Card>
            <CardTitle label="Change Password" />
            {['Current Password','New Password','Confirm Password'].map((l) => <InputRow key={l} label={l} value="" onChange={() => {}} type="password" />)}
            <button className="btn btn-primary" style={{ width:'100%' }}>Update Password</button>
          </Card>
        </div>
      )}
    </div>
  );
}