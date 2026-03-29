import { useState, useEffect, useRef } from "react";

// ─── DESIGN TOKENS ───────────────────────────────────────────────────────────
const C = {
  bg0: "#0a0e1a",
  bg1: "#0f1525",
  bg2: "#161d30",
  bg3: "#1e273d",
  border: "#2a3550",
  borderHover: "#3a4a6a",
  blue: "#4f8ef7",
  blueLight: "#7aaeff",
  blueDim: "#1a2d55",
  green: "#22d37a",
  greenDim: "#0d3320",
  amber: "#f5a623",
  amberDim: "#3a2500",
  red: "#f05252",
  redDim: "#3a0f0f",
  purple: "#a78bfa",
  purpleDim: "#2d1f5e",
  textPrimary: "#e8edf8",
  textSecondary: "#8896b3",
  textMuted: "#4a5875",
};

const font = `'IBM Plex Mono', 'Fira Code', 'Courier New', monospace`;
const fontSans = `'IBM Plex Sans', 'DM Sans', system-ui, sans-serif`;

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_RESOURCES = [
  { id: "r1", type: "S3", name: "intentops-logs-prod", region: "ap-south-1", status: "healthy", cost: 1.84, security: "A+", created: "2025-03-20" },
  { id: "r2", type: "S3", name: "dev-assets-bucket", region: "ap-south-1", status: "warning", cost: 0.43, security: "C", created: "2025-03-21" },
  { id: "r3", type: "EC2", name: "web-server-01", region: "ap-south-1", status: "healthy", cost: 12.50, security: "B", created: "2025-03-22" },
  { id: "r4", type: "S3", name: "backup-archive-2025", region: "us-east-1", status: "idle", cost: 3.20, security: "A", created: "2025-03-23" },
];

const INTENT_RESPONSES = {
  "node": {
    title: "Node.js App Infrastructure",
    desc: "Detected: web application deployment for ~100 users",
    resources: [
      { type: "EC2", name: "app-server-t3-medium", detail: "2 vCPU, 4GB RAM · Auto Scaling group · Min 1, Max 3" },
      { type: "S3", name: "app-static-assets", detail: "Public read · CloudFront CDN · SSE-S3 encryption" },
      { type: "RDS", name: "postgres-db-t3-micro", detail: "PostgreSQL 15 · Multi-AZ disabled · 20GB SSD" },
      { type: "IAM", name: "app-role-ec2", detail: "Least-privilege · S3 read + RDS connect only" },
    ],
    cost: "$18.40/month (estimated)",
    security: "B+",
    warnings: ["RDS Multi-AZ disabled — enable for production resilience"],
  },
  "s3": {
    title: "S3 Bucket",
    desc: "Detected: object storage bucket creation",
    resources: [
      { type: "S3", name: "new-bucket-prod", detail: "Private ACL · SSE-S3 · Versioning enabled · Lifecycle: 90 days" },
      { type: "IAM", name: "bucket-access-policy", detail: "Deny public access · Allow specific IAM roles only" },
    ],
    cost: "$0.023/GB/month",
    security: "A+",
    warnings: [],
  },
  "api": {
    title: "REST API Backend",
    desc: "Detected: serverless API deployment",
    resources: [
      { type: "Lambda", name: "api-handler-fn", detail: "Node.js 20 · 512MB · 30s timeout · 1M req/month free tier" },
      { type: "API GW", name: "rest-api-gateway", detail: "HTTP API · CORS enabled · Throttle: 1000 req/s" },
      { type: "DynamoDB", name: "api-data-table", detail: "On-demand capacity · PAY_PER_REQUEST · TTL enabled" },
    ],
    cost: "$2.10/month (estimated at 500k req)",
    security: "A",
    warnings: [],
  },
};

const TEMPLATE_CATALOG = [
  {
    id: "serverless-api",
    name: "Serverless API Starter",
    category: "Backend",
    desc: "HTTP API with Lambda + DynamoDB for event-driven workloads.",
    baseCost: 2.1,
    defaultSecurity: "A",
    resources: [
      { type: "Lambda", name: "api-handler", detail: "Node.js 20 · 512MB · On-demand", cost: 0.7, security: "A" },
      { type: "API GW", name: "public-http-api", detail: "CORS + throttling enabled", cost: 0.8, security: "A" },
      { type: "DynamoDB", name: "events-table", detail: "On-demand · TTL enabled", cost: 0.6, security: "A" },
    ],
  },
  {
    id: "static-site",
    name: "Static Site + CDN",
    category: "Frontend",
    desc: "S3 static hosting with CloudFront and secure bucket policy.",
    baseCost: 3.9,
    defaultSecurity: "A+",
    resources: [
      { type: "S3", name: "site-assets", detail: "Private bucket + OAC", cost: 0.9, security: "A+" },
      { type: "CDN", name: "cloudfront-dist", detail: "Global edge cache + TLS", cost: 2.6, security: "A" },
      { type: "Route53", name: "dns-zone", detail: "Managed DNS records", cost: 0.4, security: "A" },
    ],
  },
  {
    id: "container-webapp",
    name: "Container Web App",
    category: "Application",
    desc: "ECS Fargate + ALB + RDS template for web applications.",
    baseCost: 28.4,
    defaultSecurity: "B+",
    resources: [
      { type: "ECS", name: "web-service", detail: "Fargate service · Min 1 task", cost: 12.2, security: "B+" },
      { type: "ALB", name: "public-alb", detail: "HTTPS listener + health checks", cost: 4.6, security: "B" },
      { type: "RDS", name: "app-postgres", detail: "PostgreSQL t4g.micro", cost: 11.6, security: "B+" },
    ],
  },
  {
    id: "observability-kit",
    name: "Observability Kit",
    category: "Operations",
    desc: "CloudWatch dashboards, alarms, and centralized log bucket.",
    baseCost: 6.8,
    defaultSecurity: "A",
    resources: [
      { type: "CW Logs", name: "central-log-group", detail: "Retention: 30 days", cost: 2.1, security: "A" },
      { type: "CW Alarm", name: "error-rate-alarm", detail: "5xx and latency thresholds", cost: 1.5, security: "A" },
      { type: "S3", name: "ops-log-archive", detail: "Encrypted + lifecycle", cost: 3.2, security: "A+" },
    ],
  },
];

function detectIntent(input) {
  const lower = input.toLowerCase();
  if (lower.includes("node") || lower.includes("app") || lower.includes("server") || lower.includes("deploy")) return INTENT_RESPONSES["node"];
  if (lower.includes("s3") || lower.includes("bucket") || lower.includes("storage") || lower.includes("log")) return INTENT_RESPONSES["s3"];
  if (lower.includes("api") || lower.includes("lambda") || lower.includes("serverless") || lower.includes("function")) return INTENT_RESPONSES["api"];
  return INTENT_RESPONSES["node"];
}

function getScaleMultiplier(scale) {
  if (scale === "medium") return 1.8;
  if (scale === "large") return 3;
  return 1;
}

function buildAdvisorReply(input, resources) {
  const q = input.toLowerCase();
  const total = resources.reduce((s, r) => s + r.cost, 0);
  const idle = resources.filter(r => r.status === "idle");
  const warning = resources.filter(r => r.status === "warning");
  const s3 = resources.filter(r => r.type === "S3");
  const top3 = [...resources].sort((a, b) => b.cost - a.cost).slice(0, 3);

  if (q.includes("save") || q.includes("cost") || q.includes("reduce")) {
    return [
      `Current baseline is $${total.toFixed(2)}/month across ${resources.length} resources.`,
      idle.length ? `Idle resources detected: ${idle.map(r => r.name).join(", ")}.` : "No idle resources detected.",
      `Top cost drivers: ${top3.map(r => `${r.name} ($${r.cost.toFixed(2)})`).join(" · ")}`,
      "Recommendation: right-size EC2/ECS to 1 smaller tier in dev and add scheduled stop/start for non-prod.",
      "Potential savings estimate: 15–28% monthly.",
    ].join("\n");
  }

  if (q.includes("security") || q.includes("risk") || q.includes("compliance")) {
    return [
      `Security warnings: ${warning.length}.`,
      warning.length ? `Resources needing attention: ${warning.map(r => r.name).join(", ")}.` : "No warning-state resources.",
      "Action plan: enforce encryption at rest, block public access, and rotate IAM credentials every 90 days.",
      "Quick win: add AWS Config rule for S3 public read checks.",
    ].join("\n");
  }

  if (q.includes("s3") || q.includes("bucket")) {
    return [
      `You currently have ${s3.length} S3 resources in scope.`,
      "Best-practice baseline: block public access + versioning + SSE-KMS + lifecycle rules.",
      "Cost tip: move logs/archive objects to Intelligent-Tiering after 30 days.",
    ].join("\n");
  }

  return [
    "I can optimize costs, review security posture, and recommend deployment patterns.",
    "Try asking: 'How can I reduce monthly cost?' or 'Review my security risks'.",
  ].join("\n");
}

function isRepoRequiredIntent(intentType) {
  return intentType === "node" || intentType === "api";
}

function parseRepoName(repoUrl) {
  if (!repoUrl) return "unknown-repo";
  const cleaned = repoUrl.replace(/\.git$/, "");
  const parts = cleaned.split("/").filter(Boolean);
  if (parts.length < 2) return cleaned;
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
}

function mockRepoTech(input) {
  const lower = input.toLowerCase();
  if (lower.includes("node") || lower.includes("api")) return "Node.js";
  if (lower.includes("python") || lower.includes("flask") || lower.includes("django")) return "Python";
  if (lower.includes("java") || lower.includes("spring")) return "Java";
  return "Auto-detected";
}

// ─── MISSION DATA ─────────────────────────────────────────────────────────────
const XP_PER_STEP = 120;
const MISSION_STEPS = [
  {
    id: 0, title: "Name Your Bucket", icon: "📦", field: "bucketName",
    instruction: "S3 bucket names must be globally unique, lowercase, and DNS-compliant.",
    placeholder: "e.g. myapp-logs-prod",
    validate: (v) => {
      if (!v) return "Bucket name is required.";
      if (!/^[a-z0-9][a-z0-9\-]{2,61}[a-z0-9]$/.test(v)) return "3–63 chars, lowercase letters/numbers/hyphens only.";
      if (v.includes("..") || v.startsWith("xn--") || v.endsWith("-s3alias")) return "Reserved pattern detected.";
      return null;
    },
    tip: "Convention: {project}-{env}-{purpose} avoids team naming collisions.",
    security: null,
  },
  {
    id: 1, title: "Set Access Control", icon: "🔒", field: "access", type: "select",
    instruction: "Public access is the #1 cause of S3 data breaches. Start private.",
    options: [
      { value: "private", label: "Private — IAM access only" },
      { value: "authenticated", label: "Authenticated AWS users" },
      { value: "public-read", label: "⚠ Public read (anyone)" },
      { value: "public-read-write", label: "⛔ Public read/write (dangerous)" },
    ],
    tip: "Grant access via IAM policies, not S3 ACLs. ACLs are legacy.",
    security: {
      warn: ["public-read", "public-read-write"],
      message: {
        "public-read": "WARNING: All objects visible to the internet. Only for static websites.",
        "public-read-write": "CRITICAL: Anyone can upload/delete your data. Never in production.",
      },
    },
  },
  {
    id: 2, title: "Enable Encryption", icon: "🛡️", field: "encryption", type: "select",
    instruction: "Encrypts data at rest. Required for GDPR, HIPAA, SOC2 compliance.",
    options: [
      { value: "SSE-S3", label: "SSE-S3 — AWS managed (free)" },
      { value: "SSE-KMS", label: "SSE-KMS — Customer managed (auditable)" },
      { value: "SSE-C", label: "SSE-C — You manage keys (advanced)" },
      { value: "none", label: "⚠ No encryption" },
    ],
    tip: "SSE-KMS gives CloudTrail audit logs of every key usage. Prefer for compliance.",
    security: {
      warn: ["none"],
      message: { none: "WARNING: Violates GDPR, HIPAA, SOC2. Enable encryption." },
    },
  },
  {
    id: 3, title: "Configure Versioning", icon: "🔄", field: "versioning", type: "toggle",
    instruction: "Versioning retains every object version. Critical for disaster recovery.",
    tip: "Once enabled, versioning can only be suspended — not disabled. Plan lifecycle rules.",
    security: null,
  },
];

// ─── UTILITY ──────────────────────────────────────────────────────────────────
const BADGE_LEVELS = [
  { xp: 0, label: "Cloud Novice", color: C.textMuted },
  { xp: 120, label: "S3 Starter", color: C.blue },
  { xp: 240, label: "Config Pro", color: C.purple },
  { xp: 360, label: "Security Guard", color: C.amber },
  { xp: 480, label: "Cloud Engineer", color: C.green },
];
const getBadge = (xp) => BADGE_LEVELS.filter(b => xp >= b.xp).at(-1);

function Tag({ children, color = C.blue, dim = C.blueDim }) {
  return (
    <span style={{
      background: dim, color, border: `1px solid ${color}30`,
      borderRadius: 4, padding: "2px 7px", fontSize: 11, fontFamily: font,
      fontWeight: 600, letterSpacing: 0.5,
    }}>{children}</span>
  );
}

function Pill({ children, color }) {
  const map = {
    healthy: { c: C.green, d: C.greenDim },
    warning: { c: C.amber, d: C.amberDim },
    idle: { c: C.textMuted, d: C.bg3 },
    "A+": { c: C.green, d: C.greenDim },
    A: { c: C.green, d: C.greenDim },
    "B+": { c: C.blue, d: C.blueDim },
    B: { c: C.blue, d: C.blueDim },
    C: { c: C.amber, d: C.amberDim },
    D: { c: C.red, d: C.redDim },
  };
  const s = map[children] || { c: C.textSecondary, d: C.bg3 };
  return <Tag color={s.c} dim={s.d}>{children}</Tag>;
}

// ─── SIMULATED TERMINAL ───────────────────────────────────────────────────────
function Terminal({ lines, speed = 180 }) {
  const [shown, setShown] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    setShown(0);
  }, [lines]);
  useEffect(() => {
    if (shown < lines.length) {
      const t = setTimeout(() => setShown(s => s + 1), speed);
      return () => clearTimeout(t);
    }
  }, [shown, lines.length, speed]);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [shown]);
  const colorOf = (l) => {
    if (l.startsWith("✓")) return C.green;
    if (l.startsWith("⚠")) return C.amber;
    if (l.startsWith("⛔")) return C.red;
    if (l.startsWith("→")) return C.blueLight;
    if (l.startsWith("#")) return C.textMuted;
    return C.textPrimary;
  };
  return (
    <div ref={ref} style={{
      background: "#050810", border: `1px solid ${C.border}`,
      borderRadius: 8, padding: "14px 16px", fontFamily: font,
      fontSize: 12.5, lineHeight: 1.8, maxHeight: 260, overflowY: "auto",
      marginTop: 12,
    }}>
      {lines.slice(0, shown).map((l, i) => (
        <div key={i} style={{ color: colorOf(l) }}>{l}</div>
      ))}
      {shown < lines.length && <span style={{ color: C.blue, opacity: 0.7 }}>█</span>}
      {shown >= lines.length && shown > 0 && (
        <div style={{ color: C.green, marginTop: 4 }}>$ _</div>
      )}
    </div>
  );
}

// ─── SCREEN: LOGIN ────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [user, setUser] = useState("tyler@ambitgrow.io");
  const [pass, setPass] = useState("••••••••");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);

  function handleLogin() {
    setLoading(true);
    setErr(false);
    setTimeout(() => {
      setLoading(false);
      if (pass === "••••••••" || pass.length >= 4) onLogin();
      else setErr(true);
    }, 900);
  }

  const inp = {
    width: "100%", padding: "10px 14px",
    background: C.bg2, border: `1px solid ${C.border}`,
    borderRadius: 6, color: C.textPrimary, fontFamily: font,
    fontSize: 13, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{
      minHeight: "100vh", background: C.bg0, display: "flex",
      alignItems: "center", justifyContent: "center", fontFamily: fontSans,
    }}>
      <div style={{ width: 380 }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            display: "inline-block", background: C.blue,
            color: "#fff", fontFamily: font, fontWeight: 700,
            fontSize: 22, padding: "6px 16px", borderRadius: 8, letterSpacing: 1,
            marginBottom: 10,
          }}>IntentOps</div>
          <div style={{ color: C.textSecondary, fontSize: 13 }}>AI-Powered Cloud Infrastructure Assistant</div>
        </div>

        <div style={{
          background: C.bg1, border: `1px solid ${C.border}`,
          borderRadius: 12, padding: "2rem",
        }}>
          <div style={{ color: C.textSecondary, fontSize: 12, fontFamily: font, marginBottom: 20, letterSpacing: 0.5 }}>
            // SIGN IN TO CONTINUE
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: C.textSecondary, marginBottom: 6 }}>EMAIL</div>
            <input value={user} onChange={e => setUser(e.target.value)} style={inp} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: C.textSecondary, marginBottom: 6 }}>PASSWORD</div>
            <input type="password" value={pass} onChange={e => setPass(e.target.value)} style={inp} onKeyDown={e => e.key === "Enter" && handleLogin()} />
          </div>

          {err && <div style={{ color: C.red, fontSize: 12, marginBottom: 12, fontFamily: font }}>⛔ Invalid credentials</div>}

          <button onClick={handleLogin} disabled={loading} style={{
            width: "100%", padding: "11px 0",
            background: loading ? C.bg3 : C.blue, color: "#fff",
            border: "none", borderRadius: 6, fontFamily: font,
            fontWeight: 700, fontSize: 13, cursor: loading ? "not-allowed" : "pointer",
            letterSpacing: 0.5, transition: "background 0.2s",
          }}>
            {loading ? "AUTHENTICATING..." : "SIGN IN →"}
          </button>
        </div>

        <div style={{ textAlign: "center", marginTop: 16, color: C.textMuted, fontSize: 11, fontFamily: font }}>
          JWT · BCrypt · Spring Security
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN: AWS CONNECT ──────────────────────────────────────────────────────
function AWSConnectScreen({ onConnect }) {
  const [keyId, setKeyId] = useState("AKIAIOSFODNN7EXAMPLE");
  const [secret, setSecret] = useState("wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY");
  const [region, setRegion] = useState("ap-south-1");
  const [loading, setLoading] = useState(false);
  const [lines, setLines] = useState([]);
  const [done, setDone] = useState(false);

  function handleConnect() {
    setLoading(true);
    const termLines = [
      "→ Initializing AWS SDK client...",
      "→ Validating IAM credentials...",
      "✓ Identity confirmed: arn:aws:iam::123456789012:user/intentops-demo",
      "→ Checking IAM permissions...",
      "✓ S3: ListBuckets, CreateBucket, PutBucketPolicy",
      "✓ EC2: DescribeInstances, RunInstances",
      "✓ IAM: ListRoles, CreateRole, AttachPolicy",
      `→ Setting default region: ${region}`,
      "✓ Region validated: Asia Pacific (Mumbai)",
      "✓ Connection established. AES-256 key stored in session.",
      "✓ Ready.",
    ];
    setLines(termLines);
    setTimeout(() => { setDone(true); setLoading(false); }, termLines.length * 190 + 400);
  }

  const inp = {
    width: "100%", padding: "9px 12px",
    background: C.bg2, border: `1px solid ${C.border}`,
    borderRadius: 6, color: C.textPrimary, fontFamily: font,
    fontSize: 12, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{
      minHeight: "100vh", background: C.bg0, display: "flex",
      alignItems: "center", justifyContent: "center", fontFamily: fontSans,
    }}>
      <div style={{ width: 480 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontFamily: font, color: C.textMuted, marginBottom: 8, letterSpacing: 1 }}>STEP 2 OF 2</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.textPrimary }}>Connect AWS Account</div>
          <div style={{ color: C.textSecondary, fontSize: 13, marginTop: 6 }}>Your keys are encrypted with AES-256 and never stored in plaintext.</div>
        </div>

        <div style={{ background: C.bg1, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.75rem" }}>
          <div style={{ display: "grid", gap: 14, marginBottom: 16 }}>
            {[
              { label: "ACCESS KEY ID", val: keyId, set: setKeyId },
              { label: "SECRET ACCESS KEY", val: secret, set: setSecret, type: "password" },
            ].map(f => (
              <div key={f.label}>
                <div style={{ fontSize: 11, color: C.textSecondary, marginBottom: 6, fontFamily: font, letterSpacing: 0.5 }}>{f.label}</div>
                <input type={f.type || "text"} value={f.val} onChange={e => f.set(e.target.value)} style={inp} />
              </div>
            ))}
            <div>
              <div style={{ fontSize: 11, color: C.textSecondary, marginBottom: 6, fontFamily: font, letterSpacing: 0.5 }}>DEFAULT REGION</div>
              <select value={region} onChange={e => setRegion(e.target.value)} style={{ ...inp, cursor: "pointer" }}>
                <option value="ap-south-1">ap-south-1 — Asia Pacific (Mumbai)</option>
                <option value="us-east-1">us-east-1 — US East (N. Virginia)</option>
                <option value="eu-west-1">eu-west-1 — Europe (Ireland)</option>
              </select>
            </div>
          </div>

          {lines.length > 0 && <Terminal lines={lines} speed={170} />}

          {!done ? (
            <button onClick={handleConnect} disabled={loading} style={{
              width: "100%", marginTop: 16, padding: "11px 0",
              background: loading ? C.bg3 : C.blue, color: "#fff",
              border: "none", borderRadius: 6, fontFamily: font,
              fontWeight: 700, fontSize: 13, cursor: loading ? "not-allowed" : "pointer",
              letterSpacing: 0.5,
            }}>
              {loading ? "VALIDATING..." : "VALIDATE & CONNECT →"}
            </button>
          ) : (
            <button onClick={onConnect} style={{
              width: "100%", marginTop: 16, padding: "11px 0",
              background: C.green, color: C.bg0,
              border: "none", borderRadius: 6, fontFamily: font,
              fontWeight: 700, fontSize: 13, cursor: "pointer", letterSpacing: 0.5,
            }}>
              ✓ ENTER INTENTOPS →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV = [
  { id: "home", label: "Home", icon: "⌂" },
  { id: "learn", label: "Learn & Create", icon: "🎮" },
  { id: "deploy", label: "Quick Deploy", icon: "⚡" },
  { id: "templates", label: "Templates", icon: "🧩" },
  { id: "advisor", label: "AI Cost Advisor", icon: "🤖" },
  { id: "dashboard", label: "Dashboard", icon: "◈" },
];

function Sidebar({ active, onNav, xp }) {
  const badge = getBadge(xp);
  const maxXp = XP_PER_STEP * MISSION_STEPS.length;
  const pct = Math.min(100, Math.round((xp / maxXp) * 100));

  return (
    <div style={{
      width: 220, minHeight: "100vh", background: C.bg1,
      borderRight: `1px solid ${C.border}`, padding: "1.25rem 0",
      display: "flex", flexDirection: "column", flexShrink: 0,
    }}>
      <div style={{ padding: "0 1.25rem 1.25rem", borderBottom: `1px solid ${C.border}`, marginBottom: 8 }}>
        <div style={{
          fontFamily: font, fontWeight: 700, fontSize: 16,
          color: C.blue, letterSpacing: 1,
        }}>IntentOps</div>
        <div style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>Cloud Assistant · MVP</div>
      </div>

      <nav style={{ flex: 1 }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => onNav(n.id)} style={{
            width: "100%", display: "flex", alignItems: "center", gap: 10,
            padding: "10px 1.25rem", background: active === n.id ? C.bg3 : "transparent",
            border: "none", borderLeft: `3px solid ${active === n.id ? C.blue : "transparent"}`,
            color: active === n.id ? C.textPrimary : C.textSecondary,
            fontSize: 13, cursor: "pointer", textAlign: "left",
            transition: "all 0.15s", fontFamily: fontSans,
          }}>
            <span style={{ fontSize: 14, width: 18 }}>{n.icon}</span>
            {n.label}
          </button>
        ))}
      </nav>

      <div style={{ padding: "1rem 1.25rem", borderTop: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 4 }}>
          <span>XP</span><span style={{ color: badge.color }}>{xp}/{maxXp}</span>
        </div>
        <div style={{ background: C.bg3, borderRadius: 99, height: 5, overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: C.blue, borderRadius: 99, transition: "width 0.5s" }} />
        </div>
        <div style={{ fontSize: 11, color: badge.color, fontFamily: font, marginTop: 5 }}>⬡ {badge.label}</div>
      </div>
    </div>
  );
}

// ─── VIEW: HOME ────────────────────────────────────────────────────────────────
function HomeView({ onNav, resources }) {
  const totalCost = resources.reduce((s, r) => s + r.cost, 0).toFixed(2);
  const secScore = resources.filter(r => r.security === "A+" || r.security === "A").length;
  const warnings = resources.filter(r => r.status === "warning" || r.status === "idle").length;

  const cards = [
    { label: "Active Resources", value: resources.length, color: C.blue, icon: "◈" },
    { label: "Monthly Est. Cost", value: `$${totalCost}`, color: C.amber, icon: "◎" },
    { label: "Secure Resources", value: `${secScore}/${resources.length}`, color: C.green, icon: "⬡" },
    { label: "Needs Attention", value: warnings, color: warnings > 0 ? C.red : C.green, icon: "⚠" },
  ];

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.textPrimary, marginBottom: 4 }}>Good evening, Tyler</div>
        <div style={{ color: C.textSecondary, fontSize: 13 }}>Your AWS account is connected · ap-south-1 (Mumbai)</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 28 }}>
        {cards.map(c => (
          <div key={c.label} style={{
            background: C.bg2, border: `1px solid ${C.border}`,
            borderRadius: 10, padding: "1rem",
          }}>
            <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 8, letterSpacing: 0.5 }}>{c.icon} {c.label.toUpperCase()}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: c.color, fontFamily: font }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 13, color: C.textSecondary, fontFamily: font, marginBottom: 14, letterSpacing: 0.5 }}>// SELECT A MODE</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
        {[
          { id: "learn", icon: "🎮", title: "Learn & Create", desc: "Guided missions to build real infrastructure step-by-step. Earn XP.", tag: "GAMIFIED", color: C.purple },
          { id: "deploy", icon: "⚡", title: "Quick Deploy", desc: "Describe what you need in plain English. Infrastructure generated instantly.", tag: "AI-POWERED", color: C.blue },
          { id: "templates", icon: "🧩", title: "Resource Templates", desc: "Deploy curated infrastructure blueprints for common workloads.", tag: "PREBUILT", color: C.blueLight },
          { id: "advisor", icon: "🤖", title: "AI Cost Advisor", desc: "Ask for optimization recommendations, savings forecasts, and risk insights.", tag: "ASSISTED", color: C.amber },
          { id: "dashboard", icon: "◈", title: "Smart Dashboard", desc: "Live view of all your resources, costs, and security posture.", tag: "MONITORING", color: C.green },
        ].map(m => (
          <button key={m.id} onClick={() => onNav(m.id)} style={{
            background: C.bg2, border: `1px solid ${C.border}`,
            borderRadius: 10, padding: "1.5rem", textAlign: "left",
            cursor: "pointer", transition: "border-color 0.2s",
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor = m.color}
            onMouseLeave={e => e.currentTarget.style.borderColor = C.border}
          >
            <div style={{ fontSize: 26, marginBottom: 10 }}>{m.icon}</div>
            <div style={{ marginBottom: 6 }}><Tag color={m.color} dim={m.color + "20"}>{m.tag}</Tag></div>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.textPrimary, marginBottom: 6 }}>{m.title}</div>
            <div style={{ fontSize: 12, color: C.textSecondary, lineHeight: 1.6 }}>{m.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── VIEW: RESOURCE TEMPLATES ────────────────────────────────────────────────
function TemplatesView({ onResourceAdd }) {
  const [selected, setSelected] = useState(TEMPLATE_CATALOG[0]);
  const [env, setEnv] = useState("dev");
  const [scale, setScale] = useState("small");
  const [plan, setPlan] = useState(null);
  const [termLines, setTermLines] = useState([]);
  const [done, setDone] = useState(false);

  function generatePlan() {
    const mult = getScaleMultiplier(scale);
    const plannedResources = selected.resources.map((r, i) => ({
      id: `${selected.id}-${i}`,
      type: r.type,
      name: `${r.name}-${env}`,
      detail: r.detail,
      security: r.security || selected.defaultSecurity,
      cost: Number((r.cost * mult).toFixed(2)),
      region: "ap-south-1",
      status: "healthy",
      created: new Date().toISOString().split("T")[0],
    }));

    const est = plannedResources.reduce((s, r) => s + r.cost, 0);
    setPlan({ template: selected, env, scale, resources: plannedResources, estimatedCost: est });
    setTermLines([]);
    setDone(false);
  }

  function deployPlan() {
    if (!plan) return;
    const lines = [
      `# Deploy template: ${plan.template.name}`,
      `→ Environment: ${plan.env} · Scale: ${plan.scale}`,
      "→ Validating template dependencies...",
      "✓ Dependency graph resolved",
      ...plan.resources.flatMap(r => [
        `→ Creating ${r.type}: ${r.name}`,
        `✓ ${r.type} ready`,
      ]),
      `✓ Security baseline: ${plan.template.defaultSecurity}`,
      `✓ Estimated monthly cost: $${plan.estimatedCost.toFixed(2)}`,
      "✓ Template deployment complete.",
    ];
    setTermLines(lines);
    setTimeout(() => {
      setDone(true);
      onResourceAdd(plan.resources);
    }, lines.length * 180 + 300);
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary }}>Resource Templates</div>
        <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>Choose a blueprint and deploy with one action.</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 14 }}>
        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "1rem" }}>
          <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 10, letterSpacing: 0.5 }}>// TEMPLATE CATALOG</div>
          <div style={{ display: "grid", gap: 8 }}>
            {TEMPLATE_CATALOG.map(t => (
              <button key={t.id} onClick={() => setSelected(t)} style={{
                textAlign: "left", background: selected.id === t.id ? C.blueDim : C.bg0,
                border: `1px solid ${selected.id === t.id ? C.blue : C.border}`,
                borderRadius: 8, padding: "10px 12px", cursor: "pointer",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 13, color: C.textPrimary, fontFamily: font }}>{t.name}</div>
                  <Tag color={C.purple} dim={C.purpleDim}>{t.category}</Tag>
                </div>
                <div style={{ fontSize: 11, color: C.textSecondary, marginTop: 4 }}>{t.desc}</div>
                <div style={{ marginTop: 6, fontSize: 11, color: C.amber, fontFamily: font }}>◎ From ${t.baseCost.toFixed(2)}/month</div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "1rem" }}>
          <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 10, letterSpacing: 0.5 }}>// PLAN CONFIG</div>
          <div style={{ display: "grid", gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, color: C.textSecondary, marginBottom: 5, fontFamily: font }}>ENVIRONMENT</div>
              <select value={env} onChange={e => setEnv(e.target.value)} style={{ width: "100%", background: C.bg0, color: C.textPrimary, border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 10px", fontFamily: font }}>
                <option value="dev">dev</option>
                <option value="staging">staging</option>
                <option value="prod">prod</option>
              </select>
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.textSecondary, marginBottom: 5, fontFamily: font }}>SCALE</div>
              <select value={scale} onChange={e => setScale(e.target.value)} style={{ width: "100%", background: C.bg0, color: C.textPrimary, border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 10px", fontFamily: font }}>
                <option value="small">small</option>
                <option value="medium">medium</option>
                <option value="large">large</option>
              </select>
            </div>
            <button onClick={generatePlan} style={{ marginTop: 2, width: "100%", padding: "10px 0", background: C.blue, color: "#fff", border: "none", borderRadius: 6, fontFamily: font, fontWeight: 700, cursor: "pointer" }}>
              GENERATE TEMPLATE PLAN →
            </button>
          </div>
        </div>
      </div>

      {plan && (
        <div style={{ marginTop: 14, background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 14, color: C.textPrimary, fontWeight: 700 }}>{plan.template.name} · {plan.env}</div>
              <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font }}>Scale: {plan.scale} · {plan.resources.length} resources</div>
            </div>
            <Pill>{plan.template.defaultSecurity}</Pill>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {plan.resources.map(r => (
              <div key={r.id} style={{ display: "flex", justifyContent: "space-between", background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 7, padding: "9px 10px", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 12, color: C.textPrimary, fontFamily: font }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>{r.detail}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <Tag>{r.type}</Tag>
                  <div style={{ fontSize: 11, color: C.amber, fontFamily: font, marginTop: 4 }}>${r.cost.toFixed(2)}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <div style={{ fontSize: 12, color: C.textMuted, fontFamily: font }}>Estimated monthly cost: <span style={{ color: C.amber }}>${plan.estimatedCost.toFixed(2)}</span></div>
            <button onClick={deployPlan} style={{ padding: "9px 14px", background: C.green, color: C.bg0, border: "none", borderRadius: 6, fontFamily: font, fontWeight: 700, cursor: "pointer" }}>
              DEPLOY TEMPLATE →
            </button>
          </div>
          {termLines.length > 0 && <Terminal lines={termLines} speed={170} />}
          {done && (
            <div style={{ marginTop: 10, padding: "9px 12px", background: C.greenDim, border: `1px solid ${C.green}40`, borderRadius: 6, color: C.green, fontSize: 12, fontFamily: font, textAlign: "center" }}>
              ✓ Template deployment complete · Dashboard updated
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── VIEW: AI COST ADVISOR ───────────────────────────────────────────────────
function AdvisorView({ resources }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi, I am your AI Cost Advisor. Ask me about savings, security, or optimization strategies.",
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);

  function sendPrompt() {
    if (!input.trim() || typing) return;
    const userMsg = { role: "user", text: input.trim() };
    const prompt = input.trim();
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const reply = buildAdvisorReply(prompt, resources);
      setMessages(prev => [...prev, { role: "assistant", text: reply }]);
      setTyping(false);
    }, 700);
  }

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary }}>AI Cost Advisor</div>
        <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>Conversational FinOps and cloud optimization guidance.</div>
      </div>

      <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "1rem" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {["How can I reduce monthly cost?", "Review security risks", "Optimize S3 usage"].map(q => (
            <button key={q} onClick={() => setInput(q)} style={{ background: C.blueDim, color: C.blueLight, border: `1px solid ${C.blue}30`, borderRadius: 4, padding: "4px 10px", fontSize: 11, fontFamily: font, cursor: "pointer" }}>{q}</button>
          ))}
        </div>

        <div style={{ background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 8, minHeight: 280, maxHeight: 380, overflowY: "auto", padding: "10px" }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 8 }}>
              <div style={{
                maxWidth: "85%",
                background: m.role === "user" ? C.blueDim : C.bg3,
                border: `1px solid ${m.role === "user" ? `${C.blue}60` : C.border}`,
                color: m.role === "user" ? C.blueLight : C.textPrimary,
                borderRadius: 8,
                padding: "8px 10px",
                fontSize: 12,
                fontFamily: font,
                whiteSpace: "pre-line",
                lineHeight: 1.6,
              }}>
                {m.text}
              </div>
            </div>
          ))}
          {typing && <div style={{ color: C.textMuted, fontFamily: font, fontSize: 11 }}>AI advisor is analyzing your account...</div>}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendPrompt()} placeholder="Ask about cost, sizing, or security posture..." style={{ flex: 1, background: C.bg0, color: C.textPrimary, border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 11px", fontFamily: font, fontSize: 12, outline: "none" }} />
          <button onClick={sendPrompt} style={{ padding: "9px 14px", background: C.blue, color: "#fff", border: "none", borderRadius: 6, fontFamily: font, fontWeight: 700, cursor: "pointer" }}>SEND</button>
        </div>
      </div>
    </div>
  );
}

// ─── VIEW: LEARN & CREATE ─────────────────────────────────────────────────────
function LearnView({ xp, onXpGain }) {
  const [phase, setPhase] = useState("intro");
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState({});
  const [localVal, setLocalVal] = useState("");
  const [err, setErr] = useState(null);
  const [deployed, setDeployed] = useState(false);

  const currentStep = MISSION_STEPS[step];
  const totalXp = XP_PER_STEP * MISSION_STEPS.length;
  const badge = getBadge(xp);

  useEffect(() => {
    if (phase === "mission") {
      const s = MISSION_STEPS[step];
      setLocalVal(s.type === "toggle" ? false : s.type === "select" ? s.options[0].value : "");
      setErr(null);
    }
  }, [step, phase]);

  const secWarn = currentStep?.security?.warn?.includes(localVal)
    ? currentStep.security.message[localVal] : null;
  const isCritical = localVal === "public-read-write" || localVal === "none";

  function handleNext() {
    if (currentStep.validate) {
      const e = currentStep.validate(localVal);
      if (e) { setErr(e); return; }
    }
    const newConfig = { ...config, [currentStep.field]: localVal };
    setConfig(newConfig);
    onXpGain(XP_PER_STEP);
    if (step + 1 >= MISSION_STEPS.length) setPhase("deploy");
    else { setStep(step + 1); }
  }

  const termLines = config.bucketName ? [
    "→ Initializing S3 client...",
    `→ CreateBucket: ${config.bucketName}`,
    "✓ Bucket created · ap-south-1",
    `→ PutBucketAcl: ${config.access}`,
    "✓ ACL applied",
    `→ PutBucketEncryption: ${config.encryption}`,
    "✓ Encryption configured",
    config.versioning ? "→ PutBucketVersioning: Enabled" : "# Versioning: skipped",
    config.versioning ? "✓ Versioning active" : "⚠ Versioning disabled — no rollback",
    "→ PutBucketPolicy: deny-public-access",
    "✓ Policy applied",
    `✓ Security score: ${config.access === "private" && config.encryption !== "none" ? "A+" : config.access?.includes("public") ? "D" : "B"}`,
    "✓ Cost: $0.023/GB/month (S3 Standard)",
    "✓ Deployment complete.",
  ] : [];

  const inp = {
    width: "100%", padding: "9px 12px",
    background: C.bg0, border: `1px solid ${C.border}`,
    borderRadius: 6, color: C.textPrimary, fontFamily: font,
    fontSize: 13, outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary }}>Learn & Create</div>
          <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>Mission: Deploy Secure S3 Bucket</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, fontFamily: font, color: C.textMuted }}>XP · {xp}/{totalXp}</div>
          <div style={{ fontSize: 11, fontFamily: font, color: badge.color, marginTop: 2 }}>⬡ {badge.label}</div>
        </div>
      </div>

      {phase === "intro" && (
        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "2rem", textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>☁️</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: C.textPrimary, marginBottom: 8 }}>Mission: Deploy Secure S3 Bucket</div>
          <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.7, marginBottom: 24 }}>
            Configure a production-ready S3 bucket across 4 guided steps.<br />Each correct decision earns XP and unlocks your next badge.
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 24, marginBottom: 28 }}>
            {[{ icon: "⬡", label: `${totalXp} XP` }, { icon: "🔒", label: "4 security checks" }, { icon: "⚡", label: "Real SDK flow" }].map(b => (
              <div key={b.label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 18, color: C.blue }}>{b.icon}</div>
                <div style={{ fontSize: 11, color: C.textSecondary, marginTop: 4, fontFamily: font }}>{b.label}</div>
              </div>
            ))}
          </div>
          <button onClick={() => setPhase("mission")} style={{
            background: C.blue, color: "#fff", border: "none",
            padding: "11px 28px", borderRadius: 6, fontFamily: font,
            fontWeight: 700, fontSize: 13, cursor: "pointer", letterSpacing: 0.5,
          }}>START MISSION →</button>
        </div>
      )}

      {phase === "mission" && (
        <>
          <div style={{ display: "flex", gap: 5, marginBottom: 18 }}>
            {MISSION_STEPS.map((_, i) => (
              <div key={i} style={{
                flex: 1, height: 3, borderRadius: 99,
                background: i < step ? C.blue : i === step ? C.blueLight + "80" : C.bg3,
                transition: "background 0.3s",
              }} />
            ))}
          </div>

          <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <span style={{ fontSize: 20 }}>{currentStep.icon}</span>
              <div>
                <div style={{ fontWeight: 600, color: C.textPrimary, fontSize: 15 }}>{currentStep.title}</div>
                <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font }}>Step {step + 1} of {MISSION_STEPS.length} · +{XP_PER_STEP} XP</div>
              </div>
            </div>

            <div style={{ fontSize: 13, color: C.textSecondary, marginBottom: 14, lineHeight: 1.6 }}>{currentStep.instruction}</div>

            {(!currentStep.type || currentStep.type === "text") && (
              <input value={localVal} onChange={e => { setLocalVal(e.target.value); setErr(null); }}
                placeholder={currentStep.placeholder} style={{ ...inp, borderColor: err ? C.red : C.border }} />
            )}
            {currentStep.type === "select" && (
              <select value={localVal} onChange={e => { setLocalVal(e.target.value); setErr(null); }}
                style={{ ...inp, cursor: "pointer" }}>
                {currentStep.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            )}
            {currentStep.type === "toggle" && (
              <div onClick={() => setLocalVal(v => !v)}
                style={{ display: "inline-flex", alignItems: "center", gap: 10, cursor: "pointer", userSelect: "none" }}>
                <div style={{
                  width: 42, height: 22, borderRadius: 99,
                  background: localVal ? C.green : C.bg3,
                  border: `1px solid ${localVal ? C.green : C.border}`,
                  position: "relative", transition: "all 0.2s",
                }}>
                  <div style={{
                    position: "absolute", top: 2, left: localVal ? 21 : 2,
                    width: 16, height: 16, borderRadius: "50%",
                    background: localVal ? "#fff" : C.textMuted,
                    transition: "left 0.2s",
                  }} />
                </div>
                <span style={{ fontSize: 13, color: localVal ? C.green : C.textMuted, fontFamily: font }}>
                  {localVal ? "ENABLED" : "DISABLED"}
                </span>
              </div>
            )}

            {err && <div style={{ color: C.red, fontSize: 12, marginTop: 8, fontFamily: font }}>⛔ {err}</div>}

            {secWarn && (
              <div style={{
                marginTop: 12, padding: "10px 12px",
                background: isCritical ? C.redDim : C.amberDim,
                border: `1px solid ${isCritical ? C.red : C.amber}40`,
                borderRadius: 6, fontSize: 12, color: isCritical ? C.red : C.amber,
                fontFamily: font, display: "flex", gap: 8,
              }}>
                <span>{isCritical ? "⛔" : "⚠"}</span><span>{secWarn}</span>
              </div>
            )}

            <div style={{
              marginTop: 14, padding: "9px 12px",
              background: C.blueDim, borderLeft: `2px solid ${C.blue}`,
              borderRadius: "0 6px 6px 0", fontSize: 12, color: C.blueLight, fontFamily: font,
            }}>
              💡 {currentStep.tip}
            </div>

            <button onClick={handleNext} style={{
              marginTop: 14, width: "100%", padding: "10px 0",
              background: isCritical && secWarn ? C.redDim : C.blue,
              color: isCritical && secWarn ? C.red : "#fff",
              border: `1px solid ${isCritical && secWarn ? C.red : "transparent"}`,
              borderRadius: 6, fontFamily: font, fontWeight: 700,
              fontSize: 13, cursor: "pointer", letterSpacing: 0.5,
            }}>
              {isCritical && secWarn ? "PROCEED ANYWAY (NOT RECOMMENDED)" : `CONFIRM · EARN ${XP_PER_STEP} XP →`}
            </button>
          </div>
        </>
      )}

      {phase === "deploy" && (
        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.5rem" }}>
          <div style={{ textAlign: "center", marginBottom: 16, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🚀</div>
            <div style={{ fontWeight: 700, color: C.textPrimary, fontSize: 16 }}>Deploying via AWS SDK</div>
            <div style={{ fontSize: 12, color: C.textMuted, fontFamily: font, marginTop: 4 }}>Spring Boot → AWS SDK → S3</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 4 }}>
            {Object.entries(config).map(([k, v]) => (
              <div key={k} style={{ background: C.bg0, borderRadius: 6, padding: "8px 10px" }}>
                <div style={{ fontSize: 10, color: C.textMuted, fontFamily: font, letterSpacing: 0.5 }}>{k.replace(/([A-Z])/g, " $1").toUpperCase()}</div>
                <div style={{ fontSize: 12, color: C.textPrimary, fontFamily: font, marginTop: 3 }}>{String(v)}</div>
              </div>
            ))}
          </div>
          <Terminal lines={termLines} speed={200} />
          {!deployed ? (
            <button onClick={() => setDeployed(true)} style={{
              marginTop: 14, width: "100%", padding: "10px 0",
              background: C.green, color: C.bg0,
              border: "none", borderRadius: 6, fontFamily: font,
              fontWeight: 700, fontSize: 13, cursor: "pointer",
            }}>VIEW MISSION SUMMARY →</button>
          ) : (
            <div>
              <div style={{
                marginTop: 14, padding: "12px 14px",
                background: C.greenDim, border: `1px solid ${C.green}40`,
                borderRadius: 8, textAlign: "center",
              }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>🏆</div>
                <div style={{ fontWeight: 700, color: C.green, fontSize: 15, fontFamily: font }}>MISSION COMPLETE · {XP_PER_STEP * MISSION_STEPS.length} XP</div>
                <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginTop: 4 }}>Badge: {getBadge(xp).label}</div>
              </div>
              {(config.access?.includes("public") || config.encryption === "none") && (
                <div style={{
                  marginTop: 10, padding: "10px 12px",
                  background: C.redDim, border: `1px solid ${C.red}40`,
                  borderRadius: 6, fontSize: 12, color: C.red, fontFamily: font,
                }}>⚠ Security flags in your config. Review before production use.</div>
              )}
              <button onClick={() => { setPhase("intro"); setStep(0); setConfig({}); setDeployed(false); }} style={{
                marginTop: 12, width: "100%", padding: "10px 0",
                background: C.bg3, color: C.textSecondary,
                border: `1px solid ${C.border}`, borderRadius: 6,
                fontFamily: font, fontWeight: 700, fontSize: 12, cursor: "pointer",
              }}>RESTART MISSION ↺</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── VIEW: QUICK DEPLOY ────────────────────────────────────────────────────────
function QuickDeployView({ onResourceAdd }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deployError, setDeployError] = useState("");
  const [deployed, setDeployed] = useState(false);
  const [termLines, setTermLines] = useState([]);
  const [env, setEnv] = useState("staging");
  const [region, setRegion] = useState("ap-south-1");
  const [strategy, setStrategy] = useState("balanced");
  const [approval, setApproval] = useState(false);
  const [copied, setCopied] = useState(false);
  const [repoProvider, setRepoProvider] = useState("github");
  const [repoUrl, setRepoUrl] = useState("https://github.com/acme-cloud/sample-app");
  const [repoBranch, setRepoBranch] = useState("main");
  const [repoToken, setRepoToken] = useState("ghp_xxxxxdemo");
  const [repoConnected, setRepoConnected] = useState(false);
  const [repoConnecting, setRepoConnecting] = useState(false);
  const [repoMeta, setRepoMeta] = useState(null);
  const [repoLogs, setRepoLogs] = useState([]);

  const suggestions = [
    "Deploy Node.js app for 100 users",
    "Create S3 bucket for logs",
    "Set up a REST API backend",
    "Launch a production-ready API with monitoring",
  ];

  const strategyMap = {
    lean: { mult: 0.8, label: "Lean cost", color: C.green },
    balanced: { mult: 1, label: "Balanced", color: C.blue },
    performance: { mult: 1.35, label: "Performance", color: C.purple },
  };

  const typeCost = {
    EC2: 12.5,
    S3: 1.2,
    RDS: 11.6,
    IAM: 0,
    Lambda: 0.9,
    "API GW": 1.1,
    DynamoDB: 0.8,
  };

  function inferIntentType(text) {
    const lower = text.toLowerCase();
    if (lower.includes("s3") || lower.includes("bucket") || lower.includes("storage") || lower.includes("log")) return "s3";
    if (lower.includes("api") || lower.includes("lambda") || lower.includes("serverless") || lower.includes("function")) return "api";
    if (lower.includes("node") || lower.includes("app") || lower.includes("server") || lower.includes("deploy")) return "node";
    return "unknown";
  }

  function calculateConfidence(text, intentType, warningCount) {
    const lower = text.toLowerCase();
    const clarity = ["production", "secure", "users", "region", "api", "node", "s3", "database"].filter(k => lower.includes(k)).length;
    const base = intentType === "unknown" ? 62 : 78;
    const clarityBoost = Math.min(16, clarity * 3);
    const warningPenalty = warningCount > 0 ? 6 : 0;
    return Math.max(55, Math.min(98, base + clarityBoost - warningPenalty));
  }

  function getPlanNarrative(confidence, estCost, resourcesCount) {
    return [
      `Intent confidence: ${confidence}% with ${resourcesCount} resources in proposed architecture.`,
      `Estimated monthly run-rate: $${estCost.toFixed(2)} (${env}, ${region}).`,
      "Delivery acceleration: from 2-4 hours manual setup to under 4 minutes with IntentOps.",
      "Governance-ready: security posture, risk flags, and deployment trace included by default.",
    ];
  }

  function handleDeploy() {
    if (!input.trim()) return;
    setLoading(true);
    setDeployError("");
    setResult(null);
    setPlan(null);
    setDeployed(false);
    setTermLines([]);
    setApproval(false);
    setTimeout(() => {
      const detected = detectIntent(input);
      const intentType = inferIntentType(input);
      if (isRepoRequiredIntent(intentType) && !repoConnected) {
        setLoading(false);
        setDeployError("Repository access required for application deployment. Connect your GitHub repo first.");
        return;
      }
      const confidence = calculateConfidence(input, intentType, detected.warnings.length);
      const mult = strategyMap[strategy].mult;

      const plannedResources = detected.resources.map((r, idx) => {
        const base = typeCost[r.type] ?? 2;
        const amount = Number((base * mult).toFixed(2));
        return {
          id: `qd-${idx}-${Date.now()}`,
          type: r.type,
          name: `${r.name}-${env}`,
          detail: `${r.detail} · ${region}`,
          region,
          status: "healthy",
          security: detected.security,
          cost: amount,
          created: new Date().toISOString().split("T")[0],
        };
      });

      const estimatedCost = plannedResources.reduce((s, r) => s + r.cost, 0);

      setResult(detected);
      setPlan({
        intentType,
        confidence,
        estimatedCost,
        plannedResources,
        repoRequired: isRepoRequiredIntent(intentType),
        narrative: getPlanNarrative(confidence, estimatedCost, plannedResources.length),
      });
      setLoading(false);
    }, 1200);
  }

  function handleRepoConnect() {
    if (!repoUrl.trim() || !repoBranch.trim() || !repoToken.trim()) {
      setDeployError("Repo URL, branch, and token are required for GitHub connection.");
      return;
    }

    setDeployError("");
    setRepoConnecting(true);
    const repoName = parseRepoName(repoUrl);
    const logs = [
      `→ Initializing ${repoProvider} connector...`,
      `→ Validating token scope (repo:read, actions:read)...`,
      `✓ Token scope valid`,
      `→ Resolving repository: ${repoName}`,
      `→ Checking branch: ${repoBranch}`,
      `✓ Branch found`,
      "→ Detecting build config (Dockerfile/package.json/workflow)...",
      "✓ Build config detected",
      "✓ Repository connected.",
    ];
    setRepoLogs(logs);
    setTimeout(() => {
      setRepoMeta({
        provider: repoProvider,
        name: repoName,
        branch: repoBranch,
        runtime: mockRepoTech(input || "node api"),
      });
      setRepoConnected(true);
      setRepoConnecting(false);
    }, logs.length * 170 + 250);
  }

  function handleExecute() {
    if (!result || !plan || !approval) return;
    const r = result;
    const includeRepoFlow = plan.repoRequired;
    const lines = [
      `# Executing: "${input}"`,
      `→ Environment: ${env} · Region: ${region} · Strategy: ${strategyMap[strategy].label}`,
      "→ Parsing intent...",
      `✓ Detected: ${r.title}`,
      `✓ Confidence score: ${plan.confidence}%`,
      ...(includeRepoFlow ? [
        `→ Pulling source from ${repoMeta?.name || parseRepoName(repoUrl)} (${repoMeta?.branch || repoBranch})`,
        "✓ Repository clone complete",
        `→ Runtime detected: ${repoMeta?.runtime || "Node.js"}`,
        "→ Building application artifact...",
        "✓ Build successful",
        "→ Publishing artifact to deployment registry...",
        "✓ Artifact published",
      ] : [
        "# Infra-only intent: repository access not required",
      ]),
      "→ Running policy and budget guardrails...",
      "✓ Guardrails passed (IAM, encryption, budget cap)",
      "→ Generating infrastructure plan...",
      `✓ ${r.resources.length} resources identified`,
      ...plan.plannedResources.flatMap(res => [
        `→ Creating ${res.type}: ${res.name}`,
        `✓ ${res.type} provisioned`,
      ]),
      r.warnings.length > 0 ? `⚠ ${r.warnings[0]}` : "✓ No security warnings",
      `✓ Security score: ${r.security}`,
      `✓ Estimated monthly cost: $${plan.estimatedCost.toFixed(2)}`,
      "✓ Deployment analytics event emitted",
      "✓ Deployment complete.",
    ];
    setTermLines(lines);
    setTimeout(() => { setDeployed(true); onResourceAdd(plan.plannedResources); }, lines.length * 185 + 500);
  }

  function handleCopySummary() {
    if (!plan) return;
    const summary = [
      "IntentOps Quick Deploy Executive Summary",
      `Intent: ${input}`,
      `Confidence: ${plan.confidence}%`,
      `Environment: ${env}`,
      `Region: ${region}`,
      `Strategy: ${strategyMap[strategy].label}`,
      `Estimated Monthly Cost: $${plan.estimatedCost.toFixed(2)}`,
      `Security Score: ${result?.security || "N/A"}`,
      ...plan.narrative,
    ].join("\n");

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  }

  return (
    <div style={{ maxWidth: 920 }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary }}>Quick Deploy</div>
        <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>Pitch-ready autonomous deployment: intent → architecture → governance → execution.</div>
      </div>

      <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.2rem", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: C.textPrimary, fontWeight: 700 }}>Source Repository Access (MVP)</div>
          {repoConnected
            ? <Tag color={C.green} dim={C.greenDim}>Connected</Tag>
            : <Tag color={C.amber} dim={C.amberDim}>Not Connected</Tag>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "120px 1fr 150px", gap: 8 }}>
          <select value={repoProvider} onChange={e => setRepoProvider(e.target.value)} style={{ background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px", fontFamily: font, fontSize: 12 }}>
            <option value="github">GitHub</option>
          </select>
          <input value={repoUrl} onChange={e => setRepoUrl(e.target.value)} placeholder="https://github.com/org/repo" style={{ background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px 10px", fontFamily: font, fontSize: 12, outline: "none" }} />
          <input value={repoBranch} onChange={e => setRepoBranch(e.target.value)} placeholder="main" style={{ background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px 10px", fontFamily: font, fontSize: 12, outline: "none" }} />
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input type="password" value={repoToken} onChange={e => setRepoToken(e.target.value)} placeholder="GitHub token (read-only for MVP)" style={{ flex: 1, background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px 10px", fontFamily: font, fontSize: 12, outline: "none" }} />
          <button onClick={handleRepoConnect} disabled={repoConnecting} style={{ background: repoConnecting ? C.bg3 : C.blue, color: repoConnecting ? C.textMuted : "#fff", border: "none", borderRadius: 6, padding: "8px 12px", fontFamily: font, fontWeight: 700, fontSize: 12, cursor: repoConnecting ? "not-allowed" : "pointer" }}>
            {repoConnecting ? "CONNECTING..." : "CONNECT REPO"}
          </button>
        </div>

        {!!repoLogs.length && !repoConnected && <Terminal lines={repoLogs} speed={140} />}

        {repoConnected && repoMeta && (
          <div style={{ marginTop: 10, background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 11, color: C.textSecondary, fontFamily: font }}>
              {repoMeta.name} · {repoMeta.branch} · {repoMeta.runtime}
            </div>
            <button onClick={() => { setRepoConnected(false); setRepoMeta(null); setRepoLogs([]); }} style={{ background: C.bg3, color: C.textSecondary, border: `1px solid ${C.border}`, borderRadius: 5, padding: "4px 8px", fontSize: 11, fontFamily: font, cursor: "pointer" }}>
              Disconnect
            </button>
          </div>
        )}
      </div>

      <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.5rem", marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 10, letterSpacing: 0.5 }}>// DESCRIBE BUSINESS INTENT</div>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder='e.g. "Deploy Node.js app for 100 users" or "Create S3 bucket for logs"'
          rows={3}
          style={{
            width: "100%", padding: "10px 12px",
            background: C.bg0, border: `1px solid ${C.border}`,
            borderRadius: 6, color: C.textPrimary, fontFamily: font,
            fontSize: 13, resize: "none", outline: "none", boxSizing: "border-box",
            lineHeight: 1.6,
          }}
        />
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          {suggestions.map(s => (
            <button key={s} onClick={() => setInput(s)} style={{
              background: C.blueDim, color: C.blueLight, border: `1px solid ${C.blue}30`,
              borderRadius: 4, padding: "4px 10px", fontSize: 11, fontFamily: font,
              cursor: "pointer",
            }}>{s}</button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 10 }}>
          <div>
            <div style={{ fontSize: 10, color: C.textMuted, fontFamily: font, marginBottom: 4 }}>ENV</div>
            <select value={env} onChange={e => setEnv(e.target.value)} style={{ width: "100%", background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px 10px", fontFamily: font, fontSize: 12 }}>
              <option value="dev">dev</option>
              <option value="staging">staging</option>
              <option value="prod">prod</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 10, color: C.textMuted, fontFamily: font, marginBottom: 4 }}>REGION</div>
            <select value={region} onChange={e => setRegion(e.target.value)} style={{ width: "100%", background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px 10px", fontFamily: font, fontSize: 12 }}>
              <option value="ap-south-1">ap-south-1</option>
              <option value="us-east-1">us-east-1</option>
              <option value="eu-west-1">eu-west-1</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 10, color: C.textMuted, fontFamily: font, marginBottom: 4 }}>STRATEGY</div>
            <select value={strategy} onChange={e => setStrategy(e.target.value)} style={{ width: "100%", background: C.bg0, border: `1px solid ${C.border}`, borderRadius: 6, color: C.textPrimary, padding: "8px 10px", fontFamily: font, fontSize: 12 }}>
              <option value="lean">Lean cost</option>
              <option value="balanced">Balanced</option>
              <option value="performance">Performance</option>
            </select>
          </div>
        </div>

        <button onClick={handleDeploy} disabled={loading || !input.trim()} style={{
          marginTop: 14, width: "100%", padding: "11px 0",
          background: loading ? C.bg3 : C.blue, color: loading ? C.textMuted : "#fff",
          border: "none", borderRadius: 6, fontFamily: font,
          fontWeight: 700, fontSize: 13, cursor: loading ? "not-allowed" : "pointer",
          letterSpacing: 0.5,
        }}>
          {loading ? "ANALYZING INTENT..." : "⚡ GENERATE EXECUTIVE DEPLOYMENT PLAN →"}
        </button>
        {!!deployError && (
          <div style={{ marginTop: 10, padding: "8px 10px", background: C.redDim, border: `1px solid ${C.red}40`, borderRadius: 6, color: C.red, fontSize: 12, fontFamily: font }}>
            ⛔ {deployError}
          </div>
        )}
      </div>

      {result && plan && !termLines.length && (
        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 700, color: C.textPrimary, fontSize: 15 }}>{result.title}</div>
              <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>{result.desc}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Pill>{result.security}</Pill>
              <Tag color={plan.confidence >= 85 ? C.green : C.amber} dim={plan.confidence >= 85 ? C.greenDim : C.amberDim}>Confidence {plan.confidence}%</Tag>
            </div>
          </div>

          <div style={{
            marginBottom: 12, padding: "10px 12px",
            background: C.blueDim, border: `1px solid ${C.blue}40`, borderRadius: 8,
          }}>
            <div style={{ fontSize: 11, color: C.blueLight, fontFamily: font, marginBottom: 6 }}>EXECUTIVE SUMMARY</div>
            <div style={{ display: "grid", gap: 4 }}>
              {plan.narrative.map((line, i) => (
                <div key={i} style={{ color: C.textPrimary, fontSize: 12 }}>{line}</div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 6 }}>ARCHITECTURE FLOW</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {plan.plannedResources.map((r, i) => (
                <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Tag>{r.type}</Tag>
                  {i < plan.plannedResources.length - 1 && <span style={{ color: C.textMuted }}>→</span>}
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
            {plan.plannedResources.map((r) => (
              <div key={r.id} style={{
                background: C.bg0, borderRadius: 8, padding: "10px 12px",
                display: "flex", alignItems: "flex-start", gap: 12,
                border: `1px solid ${C.border}`,
              }}>
                <Tag>{r.type}</Tag>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: C.textPrimary, fontFamily: font }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginTop: 3, fontFamily: font }}>{r.detail}</div>
                </div>
                <div style={{ fontSize: 11, color: C.amber, fontFamily: font }}>${r.cost.toFixed(2)}</div>
              </div>
            ))}
          </div>

          {result.warnings.length > 0 && (
            <div style={{
              padding: "8px 12px", background: C.amberDim,
              border: `1px solid ${C.amber}40`, borderRadius: 6,
              fontSize: 12, color: C.amber, fontFamily: font, marginBottom: 12,
            }}>⚠ {result.warnings[0]}</div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: C.textMuted, fontFamily: font }}>
              <span style={{ color: C.amber }}>◎ ${plan.estimatedCost.toFixed(2)}/month</span>
            </div>
            <button onClick={handleCopySummary} style={{ background: C.bg3, color: copied ? C.green : C.textSecondary, border: `1px solid ${copied ? C.green : C.border}`, borderRadius: 5, padding: "5px 10px", fontSize: 11, fontFamily: font, cursor: "pointer" }}>
              {copied ? "✓ COPIED" : "COPY SUMMARY"}
            </button>
          </div>

          {plan.repoRequired && (
            <div style={{ marginBottom: 10, padding: "8px 10px", background: repoConnected ? C.greenDim : C.amberDim, border: `1px solid ${repoConnected ? C.green : C.amber}40`, borderRadius: 6, fontSize: 11, color: repoConnected ? C.green : C.amber, fontFamily: font }}>
              {repoConnected
                ? `✓ Source connected: ${repoMeta?.name || parseRepoName(repoUrl)} (${repoMeta?.branch || repoBranch})`
                : "⚠ App deployment requires source repo connection before execution."}
            </div>
          )}

          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 12, cursor: "pointer" }}>
            <input type="checkbox" checked={approval} onChange={e => setApproval(e.target.checked)} style={{ marginTop: 2 }} />
            <span style={{ fontSize: 11, color: C.textSecondary, lineHeight: 1.5 }}>
              I confirm budget and security guardrails for this deployment plan.
            </span>
          </label>

          <button onClick={handleExecute} disabled={!approval || (plan.repoRequired && !repoConnected)} style={{
            width: "100%", padding: "11px 0",
            background: approval && (!plan.repoRequired || repoConnected) ? C.green : C.bg3,
            color: approval && (!plan.repoRequired || repoConnected) ? C.bg0 : C.textMuted,
            border: "none", borderRadius: 6, fontFamily: font,
            fontWeight: 700, fontSize: 13, cursor: approval && (!plan.repoRequired || repoConnected) ? "pointer" : "not-allowed",
          }}>{!approval ? "APPROVAL REQUIRED" : plan.repoRequired && !repoConnected ? "CONNECT REPO REQUIRED" : "DEPLOY NOW →"}</button>
        </div>
      )}

      {termLines.length > 0 && (
        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 12, padding: "1.5rem" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.textPrimary, marginBottom: 4 }}>Executing Deployment</div>
          <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginBottom: 8 }}>Spring Boot → Policy Engine → AWS SDK</div>
          <Terminal lines={termLines} speed={180} />
          {deployed && (
            <div style={{
              marginTop: 12, padding: "10px 14px",
              background: C.greenDim, border: `1px solid ${C.green}40`,
              borderRadius: 6, fontSize: 12, color: C.green, fontFamily: font, textAlign: "center",
            }}>✓ Deployment complete · Resources added to Dashboard · Pitch artifact ready</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── VIEW: DASHBOARD ───────────────────────────────────────────────────────────
function DashboardView({ resources }) {
  const totalCost = resources.reduce((s, r) => s + r.cost, 0);
  const avgSec = ["A+", "A", "B+", "B", "C", "D"];
  const worstSec = resources.reduce((worst, r) => {
    return avgSec.indexOf(r.security) > avgSec.indexOf(worst) ? r.security : worst;
  }, "A+");

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary }}>Smart Dashboard</div>
        <div style={{ fontSize: 12, color: C.textSecondary, marginTop: 2 }}>Live resource overview · {resources.length} resources · ap-south-1</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { label: "TOTAL RESOURCES", val: resources.length, color: C.blue },
          { label: "MONTHLY COST EST.", val: `$${totalCost.toFixed(2)}`, color: C.amber },
          { label: "OVERALL SECURITY", val: worstSec, color: worstSec === "A+" || worstSec === "A" ? C.green : worstSec === "B" || worstSec === "B+" ? C.blue : C.amber },
        ].map(c => (
          <div key={c.label} style={{
            background: C.bg2, border: `1px solid ${C.border}`,
            borderRadius: 10, padding: "1rem",
          }}>
            <div style={{ fontSize: 10, color: C.textMuted, fontFamily: font, letterSpacing: 0.5, marginBottom: 8 }}>{c.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: c.color, fontFamily: font }}>{c.val}</div>
          </div>
        ))}
      </div>

      <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 80px 100px 80px 60px 70px",
          padding: "8px 14px", borderBottom: `1px solid ${C.border}`,
          fontSize: 10, color: C.textMuted, fontFamily: font, letterSpacing: 0.5,
        }}>
          {["RESOURCE", "TYPE", "REGION", "STATUS", "SEC", "COST/MO"].map(h => <div key={h}>{h}</div>)}
        </div>
        {resources.map((r, i) => (
          <div key={r.id} style={{
            display: "grid", gridTemplateColumns: "1fr 80px 100px 80px 60px 70px",
            padding: "10px 14px",
            borderBottom: i < resources.length - 1 ? `1px solid ${C.border}` : "none",
            alignItems: "center",
          }}>
            <div style={{ fontSize: 13, color: C.textPrimary, fontFamily: font }}>{r.name}</div>
            <div><Tag>{r.type}</Tag></div>
            <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font }}>{r.region}</div>
            <div><Pill>{r.status}</Pill></div>
            <div><Pill>{r.security}</Pill></div>
            <div style={{ fontSize: 12, color: C.amber, fontFamily: font }}>${r.cost.toFixed(2)}</div>
          </div>
        ))}
      </div>

      {resources.some(r => r.status === "warning" || r.status === "idle") && (
        <div style={{ background: C.bg2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "1rem" }}>
          <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, letterSpacing: 0.5, marginBottom: 10 }}>⚠ NEEDS ATTENTION</div>
          {resources.filter(r => r.status !== "healthy").map(r => (
            <div key={r.id} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "8px 0", borderBottom: `1px solid ${C.border}`,
            }}>
              <div>
                <div style={{ fontSize: 13, color: C.textPrimary, fontFamily: font }}>{r.name}</div>
                <div style={{ fontSize: 11, color: C.textMuted, fontFamily: font, marginTop: 2 }}>
                  {r.status === "idle" ? "Resource idle — potential cost waste" : "Security score below threshold"}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Pill>{r.status}</Pill>
                <button style={{
                  background: C.blueDim, color: C.blueLight, border: `1px solid ${C.blue}30`,
                  borderRadius: 4, padding: "4px 10px", fontSize: 11,
                  fontFamily: font, cursor: "pointer",
                }}>Fix →</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("login");
  const [view, setView] = useState("home");
  const [xp, setXp] = useState(0);
  const [resources, setResources] = useState(MOCK_RESOURCES);

  function addResource(payload) {
    if (Array.isArray(payload) && payload.length) {
      setResources(prev => [
        ...prev,
        ...payload.map((r, idx) => ({
          id: `r${prev.length + idx + 1}`,
          type: r.type || "EC2",
          name: r.name || `resource-${prev.length + idx + 1}`,
          region: r.region || "ap-south-1",
          status: r.status || "healthy",
          cost: Number(r.cost ?? 0),
          security: r.security || "B",
          created: r.created || new Date().toISOString().split("T")[0],
        })),
      ]);
      return;
    }

    setResources(prev => [...prev, {
      id: `r${prev.length + 1}`,
      type: payload?.type || "EC2",
      name: payload?.name || "quick-deploy-node-01",
      region: payload?.region || "ap-south-1",
      status: payload?.status || "healthy",
      cost: Number(payload?.cost ?? 18.4),
      security: payload?.security || "B+",
      created: payload?.created || new Date().toISOString().split("T")[0],
    }]);
  }

  if (screen === "login") return <LoginScreen onLogin={() => setScreen("aws")} />;
  if (screen === "aws") return <AWSConnectScreen onConnect={() => setScreen("app")} />;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.bg0, fontFamily: fontSans, color: C.textPrimary }}>
      <Sidebar active={view} onNav={setView} xp={xp} />
      <main style={{ flex: 1, padding: "2rem", overflowY: "auto" }}>
        {view === "home" && <HomeView onNav={setView} resources={resources} />}
        {view === "learn" && <LearnView xp={xp} onXpGain={(n) => setXp(p => p + n)} />}
        {view === "deploy" && <QuickDeployView onResourceAdd={addResource} />}
        {view === "templates" && <TemplatesView onResourceAdd={addResource} />}
        {view === "advisor" && <AdvisorView resources={resources} />}
        {view === "dashboard" && <DashboardView resources={resources} />}
      </main>
    </div>
  );
}
