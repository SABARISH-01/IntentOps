import { useState, useEffect } from "react";

function SecurityAlert({ message, critical = false }) {
  return (
    <div
      style={{
        marginTop: 10,
        padding: "10px 12px",
        borderRadius: 8,
        border: `1px solid ${critical ? "#fca5a5" : "#fcd34d"}`,
        background: critical ? "#fff1f2" : "#fffbeb",
        color: critical ? "#9f1239" : "#92400e",
        fontSize: 13,
      }}
    >
      {critical ? "⛔" : "⚠️"} {message}
    </div>
  );
}

function Stat({ label, value, color = "#2563eb", icon = "" }) {
  return (
    <div style={{ textAlign: "center", padding: "16px", background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function SimulatedTerminal({ lines }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(0);
  }, [lines]);

  useEffect(() => {
    if (shown < lines.length) {
      const t = setTimeout(() => setShown((v) => v + 1), 220);
      return () => clearTimeout(t);
    }
  }, [shown, lines]);

  return (
    <div
      style={{
        marginTop: 14,
        background: "#0f172a",
        color: "#cbd5e1",
        borderRadius: 10,
        padding: "14px 16px",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: 13,
        lineHeight: 1.7,
      }}
    >
      {lines.slice(0, shown).map((line, idx) => (
        <div
          key={idx}
          style={{
            color: line.startsWith("✓")
              ? "#4ade80"
              : line.startsWith("⚠")
                ? "#fbbf24"
                : line.startsWith("→")
                  ? "#7dd3fc"
                  : "#cbd5e1",
          }}
        >
          {line}
        </div>
      ))}
      {shown < lines.length && <span style={{ opacity: 0.6 }}>█</span>}
    </div>
  );
}

function DashboardModule({ history }) {
  const safeCount = history.filter((r) => r.security === "Safe").length;
  const riskCount = history.filter((r) => r.security === "Needs review").length;
  const totalCost = history.length * 0.023;

  return {
    title: "Dashboard",
    icon: "📊",
    description: "Overview & metrics",
    render: () => (
      <div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 16 }}>
          <Stat label="Resources Created" value={history.length} icon="🚀" color="#2563eb" />
          <Stat label="Secure Config" value={safeCount} icon="✓" color="#16a34a" />
          <Stat label="Needs Review" value={riskCount} icon="⚠️" color="#ea580c" />
          <Stat label="Est. Monthly Cost" value={`$${totalCost.toFixed(2)}`} icon="💰" color="#7c3aed" />
        </div>

        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 12px", color: "#0f172a" }}>Resource Breakdown</h3>
          {history.length === 0 ? (
            <div style={{ color: "#64748b", fontSize: 14 }}>No resources deployed yet. Use Quick Deploy to create infrastructure.</div>
          ) : (
            <div>
              {history.map((r) => (
                <div key={r.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #e2e8f0", fontSize: 14 }}>
                  <div>
                    <strong>{r.name}</strong>
                    <div style={{ color: "#64748b", fontSize: 12 }}>S3 Bucket · {r.access}</div>
                  </div>
                  <span style={{ color: r.security === "Safe" ? "#16a34a" : "#ea580c" }}>{r.security}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", color: "#0f172a" }}>Security Summary</h3>
          <div style={{ fontSize: 14, color: "#475569", lineHeight: 1.8 }}>
            <div>✓ {history.length} resources created this session</div>
            <div>⚠️ {riskCount} resources flagged for review</div>
            <div>📈 All resources tracked for compliance</div>
          </div>
        </div>
      </div>
    ),
  };
}

function RiskScannerModule({ history }) {
  const sampleRisks = [
    { resource: "intentops-logs-12345", risk: "Public read access enabled", severity: "CRITICAL", recommendation: "Disable public access immediately" },
    { resource: "intentops-data-67890", risk: "No versioning enabled", severity: "WARN", recommendation: "Enable versioning for recovery" },
    { resource: "intentops-backup-11111", risk: "Unencrypted storage", severity: "CRITICAL", recommendation: "Enable SSE-S3 or SSE-KMS encryption" },
  ];

  return {
    title: "Risk Scanner",
    icon: "🛡️",
    description: "Security & compliance",
    render: () => (
      <div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 12px", color: "#0f172a" }}>Detected Risks</h3>
          {sampleRisks.map((item, idx) => (
            <div key={idx} style={{ padding: "12px", marginBottom: 10, background: item.severity === "CRITICAL" ? "#fff1f2" : "#fffbeb", borderLeft: `4px solid ${item.severity === "CRITICAL" ? "#dc2626" : "#ea580c"}`, borderRadius: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 6 }}>
                <strong style={{ color: "#0f172a" }}>{item.risk}</strong>
                <span style={{ fontSize: 11, background: item.severity === "CRITICAL" ? "#dc2626" : "#ea580c", color: "#fff", padding: "3px 8px", borderRadius: 4 }}>
                  {item.severity}
                </span>
              </div>
              <div style={{ color: "#64748b", fontSize: 13, marginBottom: 6 }}>Resource: <strong>{item.resource}</strong></div>
              <div style={{ color: "#475569", fontSize: 13 }}>💡 {item.recommendation}</div>
            </div>
          ))}
        </div>

        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", color: "#0f172a" }}>Compliance Status</h3>
          <div style={{ fontSize: 14, color: "#475569", lineHeight: 1.8 }}>
            <div>🔒 <strong>GDPR:</strong> {history.length > 0 ? "Partial" : "N/A"}</div>
            <div>🔒 <strong>HIPAA:</strong> {history.length > 0 ? "Not Compliant" : "N/A"}</div>
            <div>🔒 <strong>SOC2:</strong> {history.length > 0 ? "Review Needed" : "N/A"}</div>
          </div>
        </div>
      </div>
    ),
  };
}

function ExplainAWSModule() {
  const sampleAnalysis = [
    { name: "intentops-logs-12345", type: "S3 Bucket", size: "2.5 GB", monthly_cost: "$0.06", encrypted: "No", public: "Yes", created: "2 hours ago" },
    { name: "intentops-data-67890", type: "S3 Bucket", size: "15 GB", monthly_cost: "$0.35", encrypted: "SSE-S3", public: "No", created: "1 hour ago" },
  ];

  return {
    title: "Explain My AWS",
    icon: "🔍",
    description: "Understand your resources",
    render: () => (
      <div>
        <div style={{ background: "#f0f9ff", border: "1px solid #7dd3fc", borderRadius: 12, padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 8px", color: "#0c4a6e" }}>📚 What is your AWS doing?</h3>
          <p style={{ margin: 0, color: "#0c4a6e", fontSize: 14 }}>
            You have 2 S3 buckets running. Combined monthly cost is approximately $0.41. One bucket is public (risky), the other is private and encrypted (safe).
          </p>
        </div>

        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", color: "#0f172a" }}>Your Resources at a Glance</h3>
          {sampleAnalysis.map((res, idx) => (
            <div key={idx} style={{ padding: "12px", marginBottom: 12, background: "#f8fafc", borderRadius: 8, borderLeft: "3px solid #2563eb" }}>
              <strong style={{ color: "#0f172a" }}>{res.name}</strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginTop: 8, fontSize: 13, color: "#475569" }}>
                <div>📦 {res.type}</div>
                <div>💾 {res.size}</div>
                <div>💰 {res.monthly_cost}/month</div>
                <div>🔒 {res.encrypted}</div>
                <div>👥 {res.public === "Yes" ? "🌍 Public" : "🔒 Private"}</div>
                <div>⏱️ {res.created}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  };
}

function QuickDeployModule({ history, setHistory }) {
  const [intent, setIntent] = useState("Create private encrypted S3 bucket for logs");
  const [plan, setPlan] = useState(null);
  const [deploying, setDeploying] = useState(false);

  function analyzeIntent() {
    const text = intent.trim();
    if (!text) return;

    const lower = text.toLowerCase();
    const isPublic = lower.includes("public");
    const useKms = lower.includes("kms") || lower.includes("cmk");
    const noEncryption = lower.includes("no encryption") || lower.includes("unencrypted");
    const tempWorkload = lower.includes("temp") || lower.includes("cache");

    const suggestedName = `intentops-${lower.includes("log") ? "logs" : "data"}-${Date.now().toString().slice(-5)}`;

    const nextPlan = {
      service: "Amazon S3",
      resource: suggestedName,
      access: isPublic ? "public-read" : "private",
      encryption: noEncryption ? "none" : useKms ? "SSE-KMS" : "SSE-S3",
      versioning: !tempWorkload,
      region: "ap-south-1",
      estimatedCost: "$0.023 / GB-month",
    };

    const risks = [];
    if (nextPlan.access.includes("public")) risks.push("Public access enabled. Anyone can read your objects.");
    if (nextPlan.encryption === "none") risks.push("Encryption disabled. Data-at-rest protection is missing.");
    if (!nextPlan.versioning) risks.push("Versioning disabled. Recovery from overwrite/delete is limited.");

    setPlan({ ...nextPlan, risks });
  }

  function deploy() {
    if (!plan) return;
    setDeploying(true);

    setTimeout(() => {
      setDeploying(false);
      setHistory((prev) => [
        {
          id: Date.now(),
          name: plan.resource,
          access: plan.access,
          security: plan.risks.length ? "Needs review" : "Safe",
        },
        ...prev,
      ]);
    }, 1900);
  }

  function undoLast() {
    setSessionHistory((prev) => prev.slice(1));
  }

  return {
    title: "Quick Deploy",
    icon: "⚡",
    description: "Intent-based infrastructure deployment",
    render: (onUpdate) => (
      <div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
          <h2 style={{ margin: 0, fontSize: 22, color: "#0f172a" }}>Intent-Based Cloud Deployment</h2>
          <p style={{ margin: "8px 0 14px", color: "#475569", fontSize: 14 }}>
            Describe what you want. The assistant creates a secure default plan and highlights risks.
          </p>

          <textarea
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            rows={3}
            style={{
              width: "100%",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "10px 12px",
              fontSize: 14,
              resize: "vertical",
            }}
          />

          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <button
              onClick={analyzeIntent}
              style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 8, padding: "10px 14px", cursor: "pointer", fontWeight: 600 }}
            >
              Analyze Intent
            </button>
            <button
              onClick={deploy}
              disabled={!plan || deploying}
              style={{
                background: !plan || deploying ? "#94a3b8" : "#16a34a",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                padding: "10px 14px",
                cursor: !plan || deploying ? "not-allowed" : "pointer",
                fontWeight: 600,
              }}
            >
              {deploying ? "Deploying..." : "Deploy"}
            </button>
          </div>
        </div>

        {plan && (
          <div style={{ marginTop: 14, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>Generated Plan</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8, fontSize: 14 }}>
              <div><span style={{ color: "#64748b" }}>Service:</span> <strong>{plan.service}</strong></div>
              <div><span style={{ color: "#64748b" }}>Bucket:</span> <strong>{plan.resource}</strong></div>
              <div><span style={{ color: "#64748b" }}>Access:</span> <strong>{plan.access}</strong></div>
              <div><span style={{ color: "#64748b" }}>Encryption:</span> <strong>{plan.encryption}</strong></div>
              <div><span style={{ color: "#64748b" }}>Versioning:</span> <strong>{plan.versioning ? "Enabled" : "Disabled"}</strong></div>
              <div><span style={{ color: "#64748b" }}>Region:</span> <strong>{plan.region}</strong></div>
              <div><span style={{ color: "#64748b" }}>Cost:</span> <strong>{plan.estimatedCost}</strong></div>
            </div>

            {plan.risks.map((risk, i) => (
              <SecurityAlert key={i} message={risk} critical={risk.toLowerCase().includes("encryption")} />
            ))}
          </div>
        )}

        {deploying && <SimulatedTerminal lines={lines} />}

        <div style={{ marginTop: 14, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontWeight: 700, color: "#0f172a" }}>Session Resources</div>
            <button
              onClick={undoLast}
              disabled={sessionHistory.length === 0}
              style={{
                border: "none",
                borderRadius: 7,
                padding: "6px 10px",
                background: sessionHistory.length ? "#e2e8f0" : "#f1f5f9",
                color: "#334155",
                cursor: sessionHistory.length ? "pointer" : "not-allowed",
              }}
            >
              Undo Last
            </button>
          </div>

          {sessionHistory.length === 0 ? (
            <div style={{ marginTop: 8, color: "#64748b", fontSize: 14 }}>No resources deployed in this session.</div>
          ) : (
            <div style={{ marginTop: 8 }}>
              {sessionHistory.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #e2e8f0",
                    padding: "8px 0",
                    fontSize: 14,
                  }}
                >
                  <span>
                    S3: <strong>{item.name}</strong>
                  </span>
                  <span style={{ color: item.security === "Safe" ? "#166534" : "#a16207" }}>{item.security}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    ),
  };
}
