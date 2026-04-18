// kiosk/src/components/DestinationPanel/index.jsx
import { useMemo, useCallback, useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKioskStore }           from '../../store/useKioskStore';
import { CROWD_META, DEST_COLORS } from '../../constants';
import api                         from '../../services/api';
import OnScreenKeyboard            from '../OnScreenKeyboard';
import styles                      from './DestinationPanel.module.css';

function CrowdBadge({ level }) {
  const m = CROWD_META[level] || 
            (Object.values(CROWD_META)[0]) || 
            { bg: 'rgba(255,255,255,0.1)', hex: '#A9B5DF', label: 'No Data' };

  return (
    <span className={styles.crowdBadge} style={{ background: m.bg, color: m.hex }}>
      <span className={styles.crowdDot} style={{ background: m.hex }} />
      {m.label}
    </span>
  );
}

function DestItem({ dest, selected, onSelect }) {
  const col = DEST_COLORS[dest.ui_icon] || 
              DEST_COLORS['blue'] || 
              (Object.values(DEST_COLORS)[0]) || 
              { bg: '#3B82F6' };

  return (
    <motion.div
      layout
      initial={{ opacity:0, x:-12 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-12 }}
      transition={{ duration: 0.18 }}
      role="button" tabIndex={0} aria-pressed={selected}
      className={`${styles.destItem} ${selected ? styles['destItem--selected'] : ''}`}
      onPointerDown={() => onSelect(dest)}
    >
      <div className={styles.destIcon} style={{ background: col.bg }}>
        {dest.node_type === 'ST' ? '⬆️' : '📍'}
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div className={styles.destName}>{dest.display_name}</div>
        <div className={styles.destMeta}>
          <span className={styles.destRoom}>{dest.location_desc || 'Campus Area'}</span>
          <span style={{ color:'var(--fs-text-3)', fontSize:10 }}>·</span>
          <CrowdBadge level={dest.current_density} />
        </div>
      </div>
    </motion.div>
  );
}

export default function DestinationPanel() {
  const activeFloor   = useKioskStore((s) => s.activeFloor);
  const setFloor      = useKioskStore((s) => s.setFloor);
  const searchQuery   = useKioskStore((s) => s.searchQuery);
  const setSearch     = useKioskStore((s) => s.setSearch);
  const selectedDest  = useKioskStore((s) => s.selectedDest);
  const setDest       = useKioskStore((s) => s.setDest);
  const keyboardOpen  = useKioskStore((s) => s.keyboardOpen);
  const openKeyboard  = useKioskStore((s) => s.openKeyboard);
  const closeKeyboard = useKioskStore((s) => s.closeKeyboard);

  const [buildingFloors, setBuildingFloors] = useState([]);
  const [dbNodes, setDbNodes] = useState([]);

  const currentFloorNum = parseInt(String(activeFloor).replace('F', ''), 10) || 1;

  const scrollContainerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
  };

  const handleMouseLeaveOrUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault(); 
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2; 
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  useEffect(() => {
    const fetchBuildingData = async () => {
      try {
        const bldgRes = await api.get('buildings/1/');
        const floors = bldgRes.data.floors || [];
        
        floors.sort((a, b) => a.floor_number - b.floor_number);
        setBuildingFloors(floors);

        const extractedNodes = floors.flatMap(f => 
          (f.nodes || [])
            // 👇 THE FIX: Only 'RM' (Rooms) are allowed in the discovery list
            .filter(n => n.node_type === 'RM') 
            .map(n => ({
              ...n,
              floor_number: f.floor_number 
            }))
        );
        setDbNodes(extractedNodes);
      } catch (err) {
        console.error("Failed to fetch building data:", err);
      }
    };
    fetchBuildingData();
  }, []);

  const items = useMemo(() => {
    return dbNodes.filter(node => {
      const matchesFloor = node.floor_number === currentFloorNum;
      const nodeName = node.display_name || '';
      const nodeDesc = node.location_desc || '';
      const matchesSearch = nodeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            nodeDesc.toLowerCase().includes(searchQuery.toLowerCase());
      return searchQuery.trim() ? matchesSearch : (matchesFloor && matchesSearch);
    });
  }, [dbNodes, searchQuery, currentFloorNum]);

  const floorName = searchQuery.trim()
    ? `${items.length} result${items.length !== 1 ? 's' : ''} found`
    : `Floor ${currentFloorNum}`;

  const handleSelect = useCallback((dest) => {
    setDest(dest);
    if (dest.floor_number && dest.floor_number !== currentFloorNum) {
      setFloor(typeof activeFloor === 'number' ? dest.floor_number : `F${dest.floor_number}`);
    }
  }, [setDest, setFloor, currentFloorNum, activeFloor]);

  return (
    <>
      <style>{`
        .touch-scroll-container::-webkit-scrollbar { display: none; }
        .touch-scroll-container { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* 👇 FIX 1: stopPropagation here shields the entire sidebar from the Canvas below */}
      <aside className={styles.panel} onPointerDown={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Where are you going?</h2>
          <div
            className={`${styles.searchWrap} ${keyboardOpen ? styles['searchWrap--active'] : ''}`}
            onPointerDown={openKeyboard}
          >
            <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <div className={styles.searchDisplay}>
              {searchQuery
                ? <span className={styles.searchText}>{searchQuery}</span>
                : <span className={styles.searchPlaceholder}>Search room or office…</span>
              }
              {keyboardOpen && <span className={styles.searchCursor} />}
            </div>
            {searchQuery && (
              <button type="button" className={styles.searchClearBtn}
                onPointerDown={(e) => { e.stopPropagation(); setSearch(''); }}
              >✕</button>
            )}
          </div>
        </div>

        <p className={styles.sectionLabel}>{floorName}</p>

        {!searchQuery.trim() && buildingFloors.length > 0 && (
          <div 
            className="touch-scroll-container"
            ref={scrollContainerRef}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseLeaveOrUp}
            onMouseUp={handleMouseLeaveOrUp}
            onMouseMove={handleMouseMove}
            style={{ 
              display: 'flex', gap: '8px', marginBottom: '16px', padding: '0 20px',
              overflowX: 'auto', WebkitOverflowScrolling: 'touch', scrollSnapType: 'x mandatory',
              cursor: isDragging ? 'grabbing' : 'grab' 
            }}
          >
            {buildingFloors.map(f => {
              const floorNum = f.floor_number;
              const isActive = currentFloorNum === floorNum;
              return (
                <button
                  key={f.id}
                  onPointerDown={(e) => e.stopPropagation()} // Shield for touch/pointer
                  onClick={(e) => {
                    e.stopPropagation(); // Shield for click
                    setFloor(typeof activeFloor === 'number' ? floorNum : `F${floorNum}`);
                    // 👇 FIX 2: REMOVED setDest(null). Now switching floors keeps your path active.
                  }}
                  style={{
                    flex: '0 0 auto', minWidth: '55px', scrollSnapAlign: 'start', padding: '10px 0',
                    borderRadius: '8px', border: isActive ? '1px solid #FCD34D' : '1px solid rgba(255,255,255,0.1)',
                    background: isActive ? 'rgba(252, 211, 77, 0.1)' : 'rgba(255,255,255,0.03)',
                    color: isActive ? '#FCD34D' : '#A9B5DF', fontWeight: isActive ? 'bold' : 'normal',
                    cursor: 'pointer', transition: 'all 0.2s', fontSize: '13px'
                  }}
                >
                  F{floorNum}
                </button>
              );
            })}
          </div>
        )}

        <div className={styles.list}>
          <AnimatePresence mode="popLayout">
            {items.length === 0
              ? <motion.p key="empty" initial={{ opacity:0 }} animate={{ opacity:1 }} className={styles.emptyState}>No destinations found</motion.p>
              : items.map((d) => (
                  <DestItem 
                    key={d.id} dest={d} 
                    selected={selectedDest?.id === d.id} 
                    onSelect={handleSelect} 
                  />
                ))
            }
          </AnimatePresence>
        </div>
      </aside>

      <AnimatePresence>
        {keyboardOpen && (
          <OnScreenKeyboard 
            key="osk" value={searchQuery} onChange={setSearch} 
            onClose={closeKeyboard} placeholder="Search room or office…" 
          />
        )}
      </AnimatePresence>
    </>
  );
}