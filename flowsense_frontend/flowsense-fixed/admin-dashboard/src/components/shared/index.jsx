// admin-dashboard/src/components/shared/index.jsx
// Reusable UI primitives shared across all admin pages.
import styles from './Card.module.css';

export function Card({ children, style, className = '' }) {
  return <div className={`${styles.card} ${className}`} style={style}>{children}</div>;
}

export function CardTitle({ label, icon, actions }) {
  return (
    <div className={styles.cardTitle}>
      <div className={styles.cardTitleLabel}>
        {icon && <span style={{color:'var(--fs-text-3)',display:'flex'}}>{icon}</span>}
        {label}
      </div>
      {actions && <div>{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, sub, subColor, accent = 'var(--fs-indigo)' }) {
  return (
    <div className={styles.statCard} style={{'--accent': accent}}>
      <div className={styles.statLabel}>{label}</div>
      <div className={styles.statValue}>{value}</div>
      {sub && <div style={{fontSize:11, color:subColor ?? 'var(--fs-text-3)', marginTop:6, fontWeight:700}}>{sub}</div>}
    </div>
  );
}

export function ProgBar({ pct, color }) {
  return (
    <div className={styles.progBar}>
      <div className={styles.progFill} style={{width:`${pct}%`, background:color}}/>
    </div>
  );
}

export function Badge({ children, variant = 'online' }) {
  const bg = variant === 'online' ? 'var(--fs-info)' : variant === 'offline' ? 'var(--fs-danger)' : 'var(--fs-warning)';
  return <span className={styles.badge} style={{background:bg, color:'#fff'}}>{children}</span>;
}

export function FloorTabs({ floors, active, onChange }) {
  return (
    <div style={{display:'flex', gap:6, marginBottom:12}}>
      {floors.map((f) => (
        <button key={f.key} type="button"
          className={`btn btn-sm ${active === f.key ? 'btn-primary' : 'btn-secondary'}`}
          style={{height:32, padding:'0 14px', fontSize:12, fontWeight:600}}
          onClick={() => onChange(f.key)}
        >{f.key}</button>
      ))}
    </div>
  );
}
