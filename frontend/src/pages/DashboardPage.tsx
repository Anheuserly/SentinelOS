import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Box,
  Camera,
  ChevronDown,
  Clock3,
  Crosshair,
  Database,
  FileText,
  Gauge,
  Home,
  Layers,
  LocateFixed,
  Map,
  MapPin,
  Maximize2,
  Navigation,
  Radar,
  ScanLine,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Sun,
  Target,
  UserRound,
  Video,
  Wifi,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { OperationsPage, type OperationsPageName } from './operations/OperationsPage';
import { useClock } from '../hooks/useClock';
import { useCurrentOperator } from '../hooks/useCurrentOperator';
import { useOperationalSnapshot } from '../hooks/useOperationalSnapshot';
import { useRealtimeEvents } from '../hooks/useRealtimeEvents';
import type { DroneSnapshot } from '../services/apiClient';
import styles from './DashboardPage.module.css';

const navItems: Array<{ label: OperationsPageName; icon: typeof Home }> = [
  { label: 'Dashboard', icon: Home },
  { label: 'Tactical Map', icon: Map },
  { label: 'Live Feeds', icon: Video },
  { label: 'Drone Tracking', icon: Crosshair },
  { label: 'Alerts', icon: AlertTriangle },
  { label: 'AI Analysis', icon: Bot },
  { label: 'Reports', icon: FileText },
  { label: 'Geofencing', icon: MapPin },
  { label: 'System Health', icon: Shield },
  { label: 'Settings', icon: Settings },
];

const dronePositions = ['droneNorthEast', 'droneEast', 'droneSouthWest', 'droneNorth', 'droneWest'];

function alertTone(level: string) {
  const normalized = level.toLowerCase();
  if (normalized.includes('high')) return 'red';
  if (normalized.includes('warning')) return 'orange';
  if (normalized.includes('caution')) return 'yellow';
  return 'cyan';
}

function droneTone(risk: string) {
  return risk.toLowerCase().includes('high') ? 'red' : 'green';
}

function statAccent(label: string) {
  const normalized = label.toLowerCase();
  if (normalized.includes('active')) return 'green';
  if (normalized.includes('high')) return 'red';
  if (normalized.includes('neutralized')) return 'violet';
  return 'cyan';
}

function eventClass(level: string) {
  return level.toLowerCase().replace(/\s/g, '');
}

export function DashboardPage() {
  const [activePage, setActivePage] = useState<OperationsPageName>('Dashboard');
  const { snapshot, source } = useOperationalSnapshot();
  const { events: realtimeEvents, status: realtimeStatus } = useRealtimeEvents();
  const clock = useClock();
  const operator = useCurrentOperator();
  const serviceStatus = snapshot.serviceStatus === 'operational' ? 'Operational' : snapshot.serviceStatus;
  const threatLevel = snapshot.threatLevel.charAt(0).toUpperCase() + snapshot.threatLevel.slice(1);
  const notificationCount = snapshot.alerts.filter((alert) => alert.level.toLowerCase() !== 'info').length + realtimeEvents.length;
  const currentDrones = snapshot.drones.map((drone, index) => ({
    ...drone,
    position: dronePositions[index % dronePositions.length],
  }));

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandMark}>
            <Shield size={26} />
          </div>
          <div>
            <strong>
              Sentinel<span>OS</span>
            </strong>
            <small>Airspace Intelligence</small>
          </div>
        </div>

        <nav className={styles.nav} aria-label="Primary navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              className={activePage === label ? styles.navActive : styles.navItem}
              key={label}
              type="button"
              onClick={() => setActivePage(label)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === 'Alerts' && notificationCount ? <small>{notificationCount}</small> : null}
            </button>
          ))}
        </nav>

        <section className={styles.healthPanel}>
          <h2>System Health</h2>
          {snapshot.systemHealth.map((metric) => (
            <div className={styles.healthRow} key={metric.label}>
              <div>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
              <progress className={styles.healthTrack} value={metric.level} max={100} />
            </div>
          ))}
        </section>
      </aside>

      <section className={styles.command}>
        <header className={styles.topbar}>
          <div className={styles.statusCluster}>
            <StatusBlock label="System Status" value={serviceStatus} tone="green" />
            <StatusBlock label="Active Drones" value={String(snapshot.activeDrones)} />
            <StatusBlock label="Total Alerts" value={String(snapshot.totalAlerts)} tone="red" />
            <StatusBlock label="Threat Level" value={threatLevel} tone="red" meters />
          </div>

          <div className={styles.operatorCluster}>
            <div className={styles.clock}>
              <Clock3 size={18} />
              <div>
                <strong>{clock.time}</strong>
                <span>{clock.date}</span>
              </div>
            </div>
            <button aria-label="Display mode" className={styles.iconButton} type="button" onClick={() => document.body.classList.toggle('sentinel-contrast')}>
              <Sun size={18} />
            </button>
            <button aria-label="Notifications" className={styles.iconButton} type="button" onClick={() => setActivePage('Alerts')}>
              <Bell size={18} />
              {notificationCount ? <span className={styles.badge}>{notificationCount}</span> : null}
            </button>
            <button className={styles.operator} type="button" onClick={() => setActivePage('Settings')}>
              <UserRound size={20} />
              <div>
                <strong>{operator.email.split('@')[0]}</strong>
                <span>{operator.role}</span>
              </div>
              <ChevronDown size={16} />
            </button>
          </div>
        </header>

        <div className={styles.dataSource}>
          <Activity size={14} />
          Data source: {source === 'api' ? 'Backend API' : 'Local fallback until backend is running'}
          <span>WebSocket: {realtimeStatus}</span>
        </div>

        {activePage === 'Dashboard' ? (
        <div className={styles.contentGrid}>
          <section className={styles.mainColumn}>
            <section className={styles.mapPanel} aria-label="Tactical airspace map">
              <div className={styles.mapToolbar}>
                <button type="button">
                  <Layers size={15} />
                  Map Layers
                  <ChevronDown size={14} />
                </button>
                <button type="button">
                  <LocateFixed size={15} />
                  Geofence
                  <ChevronDown size={14} />
                </button>
                <button type="button">
                  <Box size={15} />
                  Airspace View
                  <ChevronDown size={14} />
                </button>
                <div className={styles.searchBox}>
                  <Search size={15} />
                  <span>Search location...</span>
                </div>
              </div>

              <div className={styles.airspace}>
                <div className={`${styles.range} ${styles.rangeOne}`} />
                <div className={`${styles.range} ${styles.rangeTwo}`} />
                <div className={styles.restrictedZone}>
                  <Target size={24} />
                  <strong>Restricted Zone</strong>
                  <span>Sector A-14</span>
                </div>
                <div className={styles.routeGreen} />
                <div className={styles.routeRed} />
                {currentDrones.map((drone) => (
                  <DroneMarker drone={drone} key={drone.id} />
                ))}
                <div className={styles.compass}>
                  <Navigation size={18} />
                  <span>N</span>
                </div>
                <div className={styles.mapTools}>
                  <button aria-label="Select tool" type="button">
                    <ScanLine size={17} />
                  </button>
                  <button aria-label="Tracking tool" type="button">
                    <Activity size={17} />
                  </button>
                  <button aria-label="Measure tool" type="button">
                    <SlidersHorizontal size={17} />
                  </button>
                  <button aria-label="Layers tool" type="button">
                    <Layers size={17} />
                  </button>
                </div>
                <div className={styles.coordinates}>22.5726° N, 88.3639° E · ALT On</div>
                <div className={styles.scale}>0&nbsp;&nbsp;&nbsp;&nbsp;2.5&nbsp;&nbsp;&nbsp;&nbsp;5&nbsp;&nbsp;&nbsp;&nbsp;7.5&nbsp;&nbsp;&nbsp;&nbsp;10 km</div>
                <div className={styles.miniMap}>
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </section>

            <section className={styles.cameraPanel}>
              <PanelHeader title="Live Camera Feeds" action="View All" onAction={() => setActivePage('Live Feeds')} />
              <div className={styles.cameraGrid}>
                {snapshot.cameras.map((feed) => (
                  <article className={styles.cameraCard} key={feed.id}>
                    <header>
                      <span>{feed.id} | {feed.name}</span>
                      <strong>{feed.status.replace('_', ' ').toUpperCase()}</strong>
                    </header>
                    <div className={styles.videoSurface}>
                      <div className={feed.status === 'ai_lock' ? styles.detectRed : styles.detectGreen}>{feed.track}</div>
                      <div className={styles.videoControls}>
                        <Search size={14} />
                        <Camera size={14} />
                        <Crosshair size={14} />
                        <Maximize2 size={14} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className={styles.bottomGrid}>
              <section className={styles.timelinePanel}>
                <PanelHeader title="Event Timeline" action="All Events" onAction={() => setActivePage('Alerts')} />
                <div className={styles.eventRows}>
                  {realtimeEvents.map((event, index) => (
                    <div className={styles.eventRow} key={`${event.type}-${index}`}>
                      <span>{event.event?.timestamp?.slice(11, 19) ?? event.time?.slice(11, 19) ?? 'live'}</span>
                      <strong className={styles.info}>LIVE</strong>
                      <span>{event.event?.label ?? event.type}</span>
                      <span>{event.event?.sector ?? event.event?.source ?? 'backend'}</span>
                      <span>{event.event?.trackId ?? 'stream'}</span>
                      <span>{event.event?.confidence ? `${Math.round(event.event.confidence * 100)}%` : 'heartbeat'}</span>
                      <span>WS</span>
                    </div>
                  ))}
                  {snapshot.alerts.map((event) => (
                    <div className={styles.eventRow} key={`${event.time}-${event.title}`}>
                      <span>{event.time}</span>
                      <strong className={styles[eventClass(event.level)]}>{event.level.toUpperCase()}</strong>
                      <span>{event.title}</span>
                      <span>{event.sector}</span>
                      <span>{snapshot.drones[0] ? `ALT ${snapshot.drones[0].altitudeM}m` : 'ALT n/a'}</span>
                      <span>{snapshot.drones[0] ? `SPD ${snapshot.drones[0].speedKmh}km/h` : 'SPD n/a'}</span>
                      <span>{event.confidence}%</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className={styles.statsPanel}>
                <PanelHeader title="Drone Statistics" />
                <div className={styles.statGrid}>
                  {snapshot.stats.map((stat) => (
                    <article className={styles.statCard} key={stat.label}>
                      <span>{stat.label}</span>
                      <strong className={styles[statAccent(stat.label)]}>{stat.value}</strong>
                      <small>{stat.trend}</small>
                      <div className={styles.sparkline} />
                    </article>
                  ))}
                </div>
              </section>
            </section>
          </section>

          <aside className={styles.rightRail}>
            <section className={styles.alertPanel}>
              <PanelHeader title="Alerts" action="View All" onAction={() => setActivePage('Alerts')} />
              <div className={styles.alertList}>
                {snapshot.alerts.map((alert) => (
                  <article className={`${styles.alertCard} ${styles[alertTone(alert.level)]}`} key={`${alert.time}-${alert.title}`}>
                    <Radar size={34} />
                    <div>
                      <strong>{alert.level}</strong>
                      <span>{alert.title}</span>
                      <small>
                        {alert.sector} · Confidence {alert.confidence}%
                      </small>
                    </div>
                    <time>{alert.time}</time>
                  </article>
                ))}
              </div>
            </section>

            <section className={styles.summaryPanel}>
              <header>
                <div>
                  <Bot size={18} />
                  <strong>AI Situation Summary</strong>
                </div>
                <span>Generated {new Date(snapshot.generatedAt).toLocaleTimeString()}</span>
              </header>
              <p>{snapshot.summary.text} Estimated arrival to restricted zone is {snapshot.summary.eta}.</p>
              <strong>Threat Level: {snapshot.summary.threat}</strong>
              <button type="button" onClick={() => setActivePage('Reports')}>
                View Full Report
                <Navigation size={14} />
              </button>
            </section>

            <section className={styles.threatPanel}>
              <header>
                <div>
                  <span>Threat Level</span>
                  <small>Current Assessment</small>
                </div>
                <strong>{threatLevel}</strong>
              </header>
              <div className={styles.threatChart}>
                <BarChart3 size={108} />
              </div>
            </section>

            <section className={styles.systemCards}>
              <MiniStatus icon={Database} label="PostgreSQL" value="Ready" />
              <MiniStatus icon={Wifi} label="Redis Streams" value="Ready" />
              <MiniStatus icon={Gauge} label="Inference" value="Standby" />
              <MiniStatus icon={Zap} label="Agents" value="Queued" />
            </section>
          </aside>
        </div>
        ) : (
          <OperationsPage page={activePage} />
        )}
      </section>
    </main>
  );
}

function StatusBlock({
  label,
  value,
  tone,
  meters,
}: {
  label: string;
  value: string;
  tone?: 'green' | 'red';
  meters?: boolean;
}) {
  return (
    <div className={styles.statusBlock}>
      <span>{label}</span>
      <strong className={tone ? styles[tone] : undefined}>{value}</strong>
      {meters ? (
        <div className={styles.meters} aria-hidden="true">
          {Array.from({ length: 8 }).map((_, index) => (
            <i key={index} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DroneMarker({ drone }: { drone: DroneSnapshot & { position: string } }) {
  return (
    <div className={`${styles.droneMarker} ${styles[droneTone(drone.risk)]} ${styles[drone.position]}`}>
      <Navigation size={15} />
      <div>
        <strong>{drone.id}</strong>
        <span>ALT {drone.altitudeM}m</span>
        <span>SPD {drone.speedKmh}km/h</span>
      </div>
    </div>
  );
}

function PanelHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <header className={styles.panelHeader}>
      <h2>{title}</h2>
      {action ? <button type="button" onClick={onAction}>{action}</button> : null}
    </header>
  );
}

function MiniStatus({ icon: Icon, label, value }: { icon: typeof Database; label: string; value: string }) {
  return (
    <article>
      <Icon size={17} />
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
