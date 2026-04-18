// admin-dashboard/src/components/Sidebar/index.jsx
import { useAdminStore } from '../../store/useAdminStore';
import { PAGES } from '../../constants';
import styles from './Sidebar.module.css';

const NAV = [
  { section:'Overview', items:[
    { page:PAGES.DASHBOARD, label:'Dashboard',
      icon:<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".9"/><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/></svg> },
    { page:PAGES.MAP, label:'Map Annotation',
      icon:<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path d="M9 3L3 6v15l6-3 6 3 6-3V3l-6 3-6-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M9 3v15M15 6v15" stroke="currentColor" strokeWidth="1.8"/></svg> },
    { page:PAGES.ANALYTICS, label:'Analytics',
      icon:<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path d="M3 17l4-5 4 3 4-6 4 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 21h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg> },
  ]},
  { section:'Administration', items:[
    { page:PAGES.SETTINGS, label:'Settings',
      icon:<svg width="16" height="16" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" fill="none"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke="currentColor" strokeWidth="1.8" fill="none"/></svg> },
  ]},
];

export default function Sidebar() {
  const activePage    = useAdminStore((s) => s.activePage);
  const setPage       = useAdminStore((s) => s.setPage);
  const collapsed     = useAdminStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAdminStore((s) => s.toggleSidebar);

  return (
    <nav className={`${styles.sidebar} ${collapsed ? styles['sidebar--collapsed'] : ''}`}>

      {/* ── Logo row ── */}
      <div className={styles.logo}>
        {/* Collapsed: sticker logo (transparent bg) */}
        <img
          src="/logo.png"
          alt="FlowSense"
          className={styles.logoImg}
          title="FlowSense"
        />
        {/* Expanded: logo with bg + text */}
        <span className={styles.logoText}>FlowSense</span>
      </div>

      {/* ── Nav items ── */}
      <div className={styles.nav}>
        {NAV.map(({ section, items }) => (
          <div key={section}>
            <div className={styles.sectionLabel}>{section}</div>
            {items.map(({ page, label, icon }) => (
              <button key={page} type="button"
                className={`${styles.navItem} ${activePage === page ? styles['navItem--active'] : ''}`}
                onClick={() => setPage(page)}
              >
                <span className={styles.navIcon}>{icon}</span>
                <span className={styles.navLabel}>{label}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* ── User ── */}
      <div className={styles.bottom}>
        <div className={styles.navItem}>
          <div className={styles.avatar}>AD</div>
          <span className={styles.navLabel} style={{fontSize:12}}>Admin User</span>
        </div>
      </div>

      {/* ── Collapse toggle ── */}
      <button className={styles.collapseBtn} onClick={toggleSidebar} aria-label="Toggle sidebar">
        <svg width="8" height="12" fill="none" viewBox="0 0 8 12">
          <path d="M6 1L2 6l4 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </nav>
  );
}
