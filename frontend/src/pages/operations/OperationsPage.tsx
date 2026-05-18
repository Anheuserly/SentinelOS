import {
  Activity,
  AlertOctagon,
  BellRing,
  Bot,
  Camera,
  CheckCircle2,
  CircleDot,
  ClipboardCheck,
  Crosshair,
  Database,
  FileText,
  Filter,
  Gauge,
  Globe2,
  HardDrive,
  Layers,
  Lock,
  MapPin,
  Network,
  Radar,
  Route,
  Satellite,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Target,
  TerminalSquare,
  Upload,
  Video,
  Wifi,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { apiClient, type VideoDetectionResponse } from '../../services/apiClient';
import styles from './OperationsPage.module.css';

export type OperationsPageName =
  | 'Dashboard'
  | 'Tactical Map'
  | 'Live Feeds'
  | 'Drone Tracking'
  | 'Alerts'
  | 'AI Analysis'
  | 'Reports'
  | 'Geofencing'
  | 'System Health'
  | 'Settings';

interface OperationsPageProps {
  page: Exclude<OperationsPageName, 'Dashboard'>;
}

const trackingRows = [
  ['DR-019', 'High', 'Sector A-14', '210m', '78km/h', 'NE', '94%', 'Active lock'],
  ['DR-023', 'High', 'Sector A-14', '180m', '65km/h', 'W', '88%', 'Approaching zone'],
  ['DR-007', 'Medium', 'South Gate', '150m', '62km/h', 'N', '76%', 'Tracked'],
  ['DR-012', 'Low', 'North Perimeter', '120m', '45km/h', 'SE', '71%', 'Tracked'],
  ['DR-021', 'Low', 'West Perimeter', '198m', '32km/h', 'E', '65%', 'Verifying'],
];

const reports = [
  ['INC-2026-0523-014', 'Swarm approach pattern', 'High', 'Generated', '14:35'],
  ['INC-2026-0523-013', 'Restricted zone boundary breach', 'Caution', 'Reviewed', '14:11'],
  ['INC-2026-0523-012', 'Unknown aerial object', 'Warning', 'Draft', '13:48'],
  ['INC-2026-0523-011', 'Camera handoff summary', 'Info', 'Archived', '12:22'],
];

export function OperationsPage({ page }: OperationsPageProps) {
  const content = {
    'Tactical Map': <TacticalMapPage />,
    'Live Feeds': <LiveFeedsPage />,
    'Drone Tracking': <DroneTrackingPage />,
    Alerts: <AlertsPage />,
    'AI Analysis': <AIAnalysisPage />,
    Reports: <ReportsPage />,
    Geofencing: <GeofencingPage />,
    'System Health': <SystemHealthPage />,
    Settings: <SettingsPage />,
  }[page];

  return <section className={styles.page}>{content}</section>;
}

function PageHeader({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: typeof Radar;
  title: string;
  subtitle: string;
  action?: string;
}) {
  return (
    <header className={styles.header}>
      <div className={styles.titleGroup}>
        <div className={styles.titleIcon}>
          <Icon size={24} />
        </div>
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className={styles.headerActions}>
        <button type="button">
          <Filter size={16} />
          Filter
        </button>
        {action ? (
          <button type="button">
            <Upload size={16} />
            {action}
          </button>
        ) : null}
      </div>
    </header>
  );
}

function TacticalMapPage() {
  return (
    <>
      <PageHeader
        icon={Globe2}
        title="Tactical Map"
        subtitle="Operational geospatial view for sectors, drone tracks, airspace layers, and restricted zones."
        action="Import Layer"
      />
      <div className={styles.mapWorkstation}>
        <section className={styles.fullMap}>
          <div className={styles.mapControls}>
            <button type="button"><Layers size={15} /> Terrain</button>
            <button type="button"><Satellite size={15} /> Satellite</button>
            <button type="button"><Route size={15} /> Tracks</button>
            <button type="button"><Crosshair size={15} /> Center</button>
          </div>
          <div className={styles.mapCanvas}>
            <div className={styles.mapRingOne} />
            <div className={styles.mapRingTwo} />
            <div className={styles.geoFenceShape}>Restricted Zone A-14</div>
            <span className={styles.mapNodeA}>DR-019</span>
            <span className={styles.mapNodeB}>DR-023</span>
            <span className={styles.mapNodeC}>DR-007</span>
          </div>
        </section>
        <aside className={styles.stackPanel}>
          <Panel title="Active Layers">
            {['Camera coverage', 'Restricted zones', 'Drone tracks', 'Thermal overlays', 'Radar range'].map((layer) => (
              <ToggleRow label={layer} enabled key={layer} />
            ))}
          </Panel>
          <Panel title="Sector Status">
            <MetricGrid
              items={[
                ['Sectors', '12'],
                ['Restricted', '3'],
                ['Coverage', '91%'],
                ['Blind Spots', '2'],
              ]}
            />
          </Panel>
        </aside>
      </div>
    </>
  );
}

function LiveFeedsPage() {
  const feeds = ['North Perimeter', 'East Tower', 'South Gate', 'West Perimeter', 'Fuel Depot', 'Hangar Roof'];
  return (
    <>
      <PageHeader
        icon={Video}
        title="Live Feeds"
        subtitle="Multi-camera surveillance wall with AI overlays, feed health, and operator handoff controls."
        action="Add Feed"
      />
      <div className={styles.feedWall}>
        {feeds.map((feed, index) => (
          <article className={styles.largeFeed} key={feed}>
            <header>
              <span>CAM-{String(index + 1).padStart(2, '0')} | {feed}</span>
              <strong>{index === 1 ? 'AI LOCK' : 'LIVE'}</strong>
            </header>
            <div className={styles.feedImage}>
              <span className={index === 1 ? styles.redBox : styles.greenBox}>{index === 1 ? 'DR-019' : 'SCAN'}</span>
            </div>
            <footer>
              <button type="button"><Search size={14} /></button>
              <button type="button"><Camera size={14} /></button>
              <button type="button"><Crosshair size={14} /></button>
              <button type="button"><Activity size={14} /></button>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}

function DroneTrackingPage() {
  return (
    <>
      <PageHeader
        icon={Crosshair}
        title="Drone Tracking"
        subtitle="Track IDs, movement vectors, confidence, speed, altitude, and status across all monitored sectors."
        action="Export Tracks"
      />
      <div className={styles.twoColumn}>
        <section className={styles.panel}>
          <PanelTitle title="Active Track Matrix" />
          <DataTable
            headers={['ID', 'Risk', 'Sector', 'Altitude', 'Speed', 'Heading', 'Confidence', 'Status']}
            rows={trackingRows}
          />
        </section>
        <section className={styles.panel}>
          <PanelTitle title="Movement Prediction" />
          <div className={styles.predictionCard}>
            <Target size={48} />
            <strong>Restricted zone intercept likely in 2m 14s</strong>
            <p>DR-019 and DR-023 vectors converge toward Sector A-14. Recommended operator action: escalate and preserve video evidence.</p>
          </div>
          <MetricGrid items={[['Avg Speed', '56km/h'], ['Track Stability', '89%'], ['Formation', 'Wedge'], ['ETA', '2m 14s']]} />
        </section>
      </div>
    </>
  );
}

function AlertsPage() {
  const [ackStatus, setAckStatus] = useState('No alert acknowledged yet');

  const acknowledge = async () => {
    setAckStatus('Acknowledging alert...');
    try {
      await apiClient.acknowledgeAlert('demo-alert', 'operator@sentinelos.local', 'Operator reviewed high-threat alert.');
      setAckStatus('Demo alert acknowledged and audit-ready.');
    } catch (error) {
      setAckStatus(error instanceof Error ? error.message : 'Acknowledgement failed.');
    }
  };

  return (
    <>
      <PageHeader
        icon={BellRing}
        title="Alerts"
        subtitle="Prioritized incident queue for aerial threats, camera handoffs, restricted-zone events, and operator response."
        action="Create Rule"
      />
      <div className={styles.alertCommandGrid}>
        {['High Threat', 'Warning', 'Caution', 'Info'].map((level) => (
          <article className={styles.alertCommand} key={level}>
            <AlertOctagon size={28} />
            <div>
              <strong>{level}</strong>
              <span>{level === 'High Threat' ? '2 active incidents require review' : 'Automated watch active'}</span>
            </div>
            <button type="button">Open</button>
          </article>
        ))}
      </div>
      <section className={styles.panel}>
        <PanelTitle title="Response Workflow" />
        <div className={styles.workflow}>
          {['Detect', 'Classify', 'Notify', 'Assign Operator', 'Generate Report', 'Close Incident'].map((step, index) => (
            <div className={styles.workflowStep} key={step}>
              <span>{index + 1}</span>
              <strong>{step}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className={styles.panel}>
        <PanelTitle title="Operator Action" />
        <div className={styles.actionWorkbench}>
          <button type="button" onClick={acknowledge}>
            <ClipboardCheck size={16} />
            Acknowledge High-Threat Alert
          </button>
          <strong>{ackStatus}</strong>
        </div>
      </section>
    </>
  );
}

function AIAnalysisPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<VideoDetectionResponse | null>(null);
  const [status, setStatus] = useState('Ready for video upload');

  const runDetection = async () => {
    if (!selectedFile) {
      setStatus('Select a video file first.');
      return;
    }

    setStatus('Uploading video and running detector...');
    try {
      const response = await apiClient.detectVideo(selectedFile);
      setResult(response);
      setStatus(`Processed ${response.processed_frames} sampled frames in ${response.duration_ms}ms.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Video detection failed.');
    }
  };

  return (
    <>
      <PageHeader
        icon={Bot}
        title="AI Analysis"
        subtitle="Vision inference, swarm behavior detection, anomaly scoring, and AI-generated incident intelligence."
        action="Run Analysis"
      />
      <div className={styles.threeColumn}>
        <AnalysisCard icon={Radar} title="Swarm Pattern" value="Coordinated Wedge" detail="3 objects moving with converging vectors." />
        <AnalysisCard icon={Gauge} title="Threat Score" value="87 / 100" detail="High confidence restricted-zone approach." />
        <AnalysisCard icon={Bot} title="Agent Summary" value="Ready" detail="Incident report draft available for operator review." />
      </div>
      <section className={styles.panel}>
        <PanelTitle title="Video Detection MVP" />
        <div className={styles.uploadWorkbench}>
          <label>
            <Upload size={18} />
            <span>{selectedFile ? selectedFile.name : 'Select drone/CCTV video'}</span>
            <input
              accept="video/*"
              type="file"
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <button type="button" onClick={runDetection}>
            <Radar size={16} />
            Run Detection
          </button>
          <strong>{status}</strong>
        </div>
        {result ? (
          <div className={styles.detectionResult}>
            <MetricGrid
              items={[
                ['Detections', String(result.detections.length)],
                ['Frames', String(result.processed_frames)],
                ['Duration', `${result.duration_ms}ms`],
                ['Source', result.source],
              ]}
            />
            <p>{result.message}</p>
          </div>
        ) : null}
      </section>
      <section className={styles.panel}>
        <PanelTitle title="Model Pipeline" />
        <div className={styles.pipeline}>
          {['Frame Ingestion', 'YOLO Detection', 'Object Tracking', 'Threat Scoring', 'AI Summary', 'Operator Alert'].map((item) => (
            <div className={styles.pipelineNode} key={item}>
              <CheckCircle2 size={18} />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function ReportsPage() {
  return (
    <>
      <PageHeader
        icon={FileText}
        title="Reports"
        subtitle="Incident summaries, operator notes, evidence bundles, detection logs, and executive security exports."
        action="New Report"
      />
      <section className={styles.panel}>
        <PanelTitle title="Incident Reports" />
        <DataTable headers={['Report ID', 'Title', 'Severity', 'Status', 'Updated']} rows={reports} />
      </section>
      <div className={styles.threeColumn}>
        <AnalysisCard icon={ClipboardCheck} title="Evidence Bundles" value="14" detail="Video clips, snapshots, and event metadata." />
        <AnalysisCard icon={FileText} title="Draft Reports" value="3" detail="Awaiting operator review and approval." />
        <AnalysisCard icon={Database} title="Audit Records" value="1,248" detail="Immutable operational event history." />
      </div>
    </>
  );
}

function GeofencingPage() {
  return (
    <>
      <PageHeader
        icon={MapPin}
        title="Geofencing"
        subtitle="Define protected zones, escalation rings, response policies, and sector-specific detection rules."
        action="New Zone"
      />
      <div className={styles.twoColumn}>
        <section className={styles.panel}>
          <PanelTitle title="Protected Zones" />
          {['Sector A-14 Restricted', 'Fuel Depot Inner Ring', 'Runway Approach Corridor', 'VIP Convoy Temporary Zone'].map((zone) => (
            <ZoneRow zone={zone} key={zone} />
          ))}
        </section>
        <section className={styles.panel}>
          <PanelTitle title="Rule Builder" />
          <div className={styles.ruleBuilder}>
            <ToggleRow label="Escalate on high confidence drone detection" enabled />
            <ToggleRow label="Generate incident report automatically" enabled />
            <ToggleRow label="Require human approval before external notification" enabled />
            <ToggleRow label="Trigger hardware countermeasure workflow" />
          </div>
        </section>
      </div>
    </>
  );
}

function SystemHealthPage() {
  return (
    <>
      <PageHeader
        icon={Shield}
        title="System Health"
        subtitle="Service uptime, AI latency, stream quality, storage, database readiness, and deployment health."
        action="Run Diagnostic"
      />
      <div className={styles.healthGrid}>
        <AnalysisCard icon={Bot} title="AI Engine" value="Online" detail="Inference standby, model route ready." />
        <AnalysisCard icon={Wifi} title="WebSocket" value="Ready" detail="Event stream endpoint available." />
        <AnalysisCard icon={Database} title="PostgreSQL" value="Waiting" detail="Docker service configured." />
        <AnalysisCard icon={Network} title="Redis" value="Waiting" detail="Realtime cache configured." />
        <AnalysisCard icon={HardDrive} title="Storage" value="82%" detail="Detection logs and evidence store." />
        <AnalysisCard icon={TerminalSquare} title="Backend" value="Go Ready" detail="Requires local Go install for tests." />
      </div>
    </>
  );
}

function SettingsPage() {
  const [email, setEmail] = useState('operator@sentinelos.local');
  const [password, setPassword] = useState('local-dev-password');
  const [authStatus, setAuthStatus] = useState('Not signed in');

  const login = async () => {
    setAuthStatus('Signing in...');
    try {
      const response = await apiClient.login(email, password);
      setAuthStatus(`Signed in as ${response.operator} (${response.role})`);
    } catch (error) {
      setAuthStatus(error instanceof Error ? error.message : 'Login failed.');
    }
  };

  return (
    <>
      <PageHeader
        icon={Settings}
        title="Settings"
        subtitle="Operator access, API endpoints, AI thresholds, camera configuration, and deployment controls."
        action="Save Profile"
      />
      <div className={styles.twoColumn}>
        <Panel title="Security">
          <ToggleRow label="JWT authentication" enabled />
          <ToggleRow label="Role-based access control" enabled />
          <ToggleRow label="Audit logs" enabled />
          <ToggleRow label="Secure WebSocket channels" />
        </Panel>
        <Panel title="Detection Thresholds">
          <SettingRow label="Drone confidence" value="0.45" />
          <SettingRow label="Threat escalation" value="0.80" />
          <SettingRow label="Track persistence" value="12 frames" />
          <SettingRow label="Incident retention" value="180 days" />
        </Panel>
      </div>
      <section className={styles.panel}>
        <PanelTitle title="Operator Login Workflow" />
        <div className={styles.authWorkbench}>
          <input value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Operator email" />
          <input value={password} onChange={(event) => setPassword(event.target.value)} aria-label="Operator password" type="password" />
          <button type="button" onClick={login}>
            <Lock size={16} />
            Sign In
          </button>
          <strong>{authStatus}</strong>
        </div>
      </section>
      <section className={styles.panel}>
        <PanelTitle title="Deployment Targets" />
        <div className={styles.pipeline}>
          {['Local Docker', 'Linux GPU Server', 'Edge Jetson', 'Kubernetes Future'].map((item) => (
            <div className={styles.pipelineNode} key={item}>
              <Lock size={18} />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.panel}>
      <PanelTitle title={title} />
      <div className={styles.panelBody}>{children}</div>
    </section>
  );
}

function PanelTitle({ title }: { title: string }) {
  return (
    <header className={styles.panelTitle}>
      <h2>{title}</h2>
      <CircleDot size={15} />
    </header>
  );
}

function ToggleRow({ label, enabled = false }: { label: string; enabled?: boolean }) {
  return (
    <div className={styles.toggleRow}>
      <span>{label}</span>
      <strong className={enabled ? styles.enabled : undefined}>{enabled ? 'Enabled' : 'Manual'}</strong>
    </div>
  );
}

function MetricGrid({ items }: { items: string[][] }) {
  return (
    <div className={styles.metricGrid}>
      {items.map(([label, value]) => (
        <article key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </article>
      ))}
    </div>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className={styles.table}>
      <div className={styles.tableHeader}>
        {headers.map((header) => (
          <span key={header}>{header}</span>
        ))}
      </div>
      {rows.map((row) => (
        <div className={styles.tableRow} key={row.join('-')}>
          {row.map((cell) => (
            <span key={cell}>{cell}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

function AnalysisCard({
  icon: Icon,
  title,
  value,
  detail,
}: {
  icon: typeof Radar;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <article className={styles.analysisCard}>
      <Icon size={24} />
      <span>{title}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function ZoneRow({ zone }: { zone: string }) {
  return (
    <div className={styles.zoneRow}>
      <MapPin size={17} />
      <span>{zone}</span>
      <strong>Active</strong>
    </div>
  );
}

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.settingRow}>
      <span>{label}</span>
      <strong>{value}</strong>
      <SlidersHorizontal size={16} />
    </div>
  );
}
