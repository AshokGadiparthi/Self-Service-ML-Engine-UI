import { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// LIVE PIPELINE PROGRESS — Real-time Connected Circle Visualization
// ═══════════════════════════════════════════════════════════════════════════
//
// Polls GET /api/v1/ai-agent/status/{run_id} every 2 seconds
//
// Data shape from API:
// {
//   run_id, status, current_step, progress (0-100),
//   total_steps: 7, completed_steps: N, failed_steps: N,
//   steps_log: [
//     { step: "data_loading", status: "completed", job_id: "xxx", time_sec: 7.3 },
//     { step: "data_validation", status: "failed", job_id: "xxx", time_sec: 3.1, error: "..." },
//     ...
//   ],
//   target_column, problem_type, best_algorithm, best_accuracy, execution_time
// }
// ═══════════════════════════════════════════════════════════════════════════

const API_BASE = "http://192.168.1.147:8000/api/v1/ai-agent";

const PIPELINE_STEPS = [
  { key: "data_loading",        label: "Data Loading",    icon: "📥", shortLabel: "Load" },
  { key: "data_validation",     label: "Validation",      icon: "🔍", shortLabel: "Validate" },
  { key: "data_cleaning",       label: "Data Cleaning",   icon: "🧹", shortLabel: "Clean" },
  { key: "feature_engineering",  label: "Feature Eng.",   icon: "⚙️", shortLabel: "Features" },
  { key: "model_training",      label: "Model Training",  icon: "🎯", shortLabel: "Train" },
  { key: "algorithms",          label: "50+ Algorithms",  icon: "🧬", shortLabel: "Algos" },
  { key: "ensemble",            label: "Ensemble",        icon: "🏆", shortLabel: "Ensemble" },
];

// ── Color System ───────────────────────────────────────────────────────
const C = {
  // Backgrounds
  pageBg:     "#FAFAFA",
  cardBg:     "#FFFFFF",
  surfaceBg:  "#F8F9FA",
  hoverBg:    "#F1F3F5",
  // Status
  idle:       "#94A3B8",
  idleText:   "#64748B",
  running:    "#6366F1",    // indigo pulse
  runGlow:    "#818CF8",
  completed:  "#10B981",    // emerald
  compGlow:   "#34D399",
  failed:     "#EF4444",
  failGlow:   "#F87171",
  skipped:    "#F59E0B",
  // Text
  text:       "#1F2937",
  textMuted:  "#6B7280",
  textDim:    "#9CA3AF",
  // Accents
  accent:     "#6366F1",
  border:     "#E5E7EB",
  connector:  "#D1D5DB",
  // Font
  mono: "'JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Fira Code', monospace",
  sans: "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
};


// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

export default function LivePipelineProgress({ 
  runId, 
  onComplete, 
  onDiagnose, 
  collapsed = false,
  projectName = "Auto-ML Run"
}: {
  runId: string;
  onComplete?: (data: any) => void;
  onDiagnose?: (jobId: string) => void;
  collapsed?: boolean;
  projectName?: string;
}) {
  const [status, setStatus] = useState<any>(null);
  const [expanded, setExpanded] = useState(!collapsed);
  const [selectedStep, setSelectedStep] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const pollRef = useRef<any>(null);
  const timerRef = useRef<any>(null);
  const startTimeRef = useRef(Date.now());

  // ── Polling ────────────────────────────────────────────────────────
  const poll = useCallback(async () => {
    if (!runId) return;
    try {
      const res = await fetch(`${API_BASE}/status/${runId}`);
      if (!res.ok) {
        console.warn(`Failed to fetch status for ${runId}: ${res.status}`);
        return;
      }
      const data = await res.json();
      
      console.log(`[LivePipeline] Poll result for ${runId}:`, {
        status: data.status,
        current_step: data.current_step,
        progress: data.progress,
        completed_steps: data.completed_steps,
        total_steps: data.total_steps,
      });
      
      setStatus(data);

      // Only stop polling if definitely done
      const isDone = data.status === "completed" || data.status === "failed";
      if (isDone) {
        console.log(`[LivePipeline] Run ${runId} finished with status: ${data.status}`);
        if (pollRef.current) clearInterval(pollRef.current);
        if (timerRef.current) clearInterval(timerRef.current);
        onComplete?.(data);
      }
    } catch (e) {
      console.error("Poll failed:", e);
    }
  }, [runId, onComplete]);

  useEffect(() => {
    if (!runId) return;
    startTimeRef.current = Date.now();
    poll(); // immediate first fetch
    pollRef.current = setInterval(poll, 2000);
    timerRef.current = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(timerRef.current);
    };
  }, [runId, poll]);

  if (!status) return null;

  // ── Derive step states ─────────────────────────────────────────────
  const stepsLog = status.steps_log || [];
  const currentStep = status.current_step;
  const isRunning = status.status === "running" || status.status === "pending";
  const isDone = status.status === "completed" || status.status === "failed";

  const getStepState = (stepKey: string) => {
    const logged = stepsLog.find((s: any) => s.step === stepKey);
    if (logged?.status === "completed") return "completed";
    if (logged?.status === "failed") return "failed";
    if (currentStep === stepKey && isRunning) return "running";
    // Check if this step comes after current — pending
    const currentIdx = PIPELINE_STEPS.findIndex(s => s.key === currentStep);
    const thisIdx = PIPELINE_STEPS.findIndex(s => s.key === stepKey);
    if (isRunning && thisIdx > currentIdx && currentIdx >= 0) return "pending";
    if (isDone && !logged) return "skipped";
    return "idle";
  };

  const getStepLog = (stepKey: string) => stepsLog.find((s: any) => s.step === stepKey);

  const completedCount = stepsLog.filter((s: any) => s.status === "completed").length;
  const failedCount = stepsLog.filter((s: any) => s.status === "failed").length;
  const totalTime = status.execution_time || elapsedSec;

  // ── Connector state (green if BOTH endpoints completed) ────────────
  const getConnectorState = (fromIdx: number) => {
    const fromState = getStepState(PIPELINE_STEPS[fromIdx].key);
    const toState = getStepState(PIPELINE_STEPS[fromIdx + 1].key);
    if (fromState === "completed" && (toState === "completed" || toState === "running")) return "active";
    if (fromState === "completed") return "half";
    return "idle";
  };

  return (
    <div style={{
      background: C.cardBg,
      border: `1px solid ${expanded && isRunning ? C.accent + "40" : C.border}`,
      borderRadius: 12,
      overflow: "hidden",
      transition: "all 0.3s ease",
      boxShadow: isRunning ? `0 0 30px ${C.accent}08` : "0 1px 3px rgba(0,0,0,0.05)",
    }}>
      {/* Inline keyframe animations */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');
        @keyframes pipelinePulse {
          0%, 100% { box-shadow: 0 0 0 0 ${C.runGlow}60; }
          50% { box-shadow: 0 0 0 12px ${C.runGlow}00; }
        }
        @keyframes pipelineSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes pipelineFlowDash {
          to { stroke-dashoffset: -20; }
        }
        @keyframes pipelineCheckPop {
          0% { transform: scale(0); }
          50% { transform: scale(1.3); }
          100% { transform: scale(1); }
        }
        @keyframes pipelineFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pipelineGlowTravel {
          0% { left: 0%; opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { left: 100%; opacity: 0; }
        }
      `}</style>

      {/* ── Header Bar (always visible, clickable to expand) ──────── */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 18px",
          cursor: "pointer",
          background: isRunning
            ? `linear-gradient(135deg, ${C.cardBg}, ${C.accent}05)`
            : C.cardBg,
          borderBottom: expanded ? `1px solid ${C.border}` : "none",
          transition: "all 0.2s",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Status indicator */}
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: isRunning ? C.running
              : status.status === "completed" ? C.completed
              : status.status === "failed" ? C.failed
              : C.idle,
            animation: isRunning ? "pipelinePulse 2s infinite" : "none",
          }} />

          {/* Target + mode badge */}
          <span style={{ color: C.text, fontSize: 13, fontWeight: 700, fontFamily: C.sans }}>
            {projectName}
          </span>
          <span style={{
            padding: "2px 8px", borderRadius: 4, fontSize: 9, fontWeight: 600,
            fontFamily: C.mono,
            background: C.accent + "15", color: C.accent,
          }}>
            {status.mode || 'suggest'}
          </span>
          <span style={{ color: C.textDim, fontSize: 10, fontFamily: C.mono }}>
            {status.run_id?.slice(0, 8)}...
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Mini progress circles when collapsed */}
          {!expanded && (
            <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
              {PIPELINE_STEPS.map((step, i) => {
                const state = getStepState(step.key);
                return (
                  <div key={i} style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: state === "completed" ? C.completed
                      : state === "failed" ? C.failed
                      : state === "running" ? C.running
                      : C.idle,
                    transition: "all 0.3s",
                    animation: state === "running" ? "pipelinePulse 2s infinite" : "none",
                  }} />
                );
              })}
            </div>
          )}

          {/* Step counter */}
          <span style={{ color: C.textMuted, fontSize: 11, fontFamily: C.mono, minWidth: 55, textAlign: "right" }}>
            {completedCount}/{status.total_steps || 7}
            {failedCount > 0 && <span style={{ color: C.failed }}> · {failedCount}✗</span>}
          </span>

          {/* Timer */}
          <span style={{ color: C.textDim, fontSize: 11, fontFamily: C.mono, minWidth: 40, textAlign: "right" }}>
            {formatTime(totalTime)}
          </span>

          {/* Expand arrow */}
          <span style={{
            color: C.textDim, fontSize: 14,
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s",
          }}>▾</span>
        </div>
      </div>

      {/* ── Expanded Content ──────────────────────────────────────── */}
      {expanded && (
        <div style={{
          padding: "20px 18px",
          animation: "pipelineFadeIn 0.3s ease",
        }}>

          {/* ── Pipeline Stepper: Connected Circles ────────────────── */}
          <div style={{
            display: "flex", alignItems: "flex-start", justifyContent: "space-between",
            position: "relative", padding: "0 6px", marginBottom: 24,
          }}>
            {PIPELINE_STEPS.map((step, i) => {
              const state = getStepState(step.key);
              const log = getStepLog(step.key);
              const isSelected = selectedStep === step.key;

              return (
                <div key={step.key} style={{ display: "contents" }}>
                  {/* ── CONNECTOR LINE (between circles) ──────────── */}
                  {i > 0 && (
                    <div style={{
                      flex: 1, display: "flex", alignItems: "center",
                      height: 48, position: "relative",
                      marginTop: 0,
                    }}>
                      <svg width="100%" height="4" style={{ overflow: "visible", marginTop: 24 }}>
                        {/* Background track */}
                        <line x1="0" y1="2" x2="100%" y2="2"
                          stroke={C.connector} strokeWidth="2.5" strokeLinecap="round" />
                        {/* Active overlay */}
                        {getConnectorState(i - 1) !== "idle" && (
                          <line x1="0" y1="2"
                            x2={getConnectorState(i - 1) === "active" ? "100%" : "50%"}
                            y2="2"
                            stroke={C.completed} strokeWidth="2.5" strokeLinecap="round"
                            style={{ transition: "all 0.6s ease" }} />
                        )}
                        {/* Animated flow for running connector */}
                        {getConnectorState(i - 1) === "half" && (
                          <line x1="0" y1="2" x2="100%" y2="2"
                            stroke={C.runGlow} strokeWidth="2" strokeLinecap="round"
                            strokeDasharray="5 12"
                            style={{ animation: "pipelineFlowDash 1s linear infinite" }} />
                        )}
                      </svg>

                      {/* Traveling glow dot on active connector */}
                      {state === "running" && (
                        <div style={{
                          position: "absolute", top: 22, width: 5, height: 5,
                          borderRadius: "50%", background: C.runGlow,
                          boxShadow: `0 0 8px ${C.runGlow}`,
                          animation: "pipelineGlowTravel 1.5s ease-in-out infinite",
                        }} />
                      )}
                    </div>
                  )}

                  {/* ── STEP NODE (circle + label) ─────────────────── */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStep(isSelected ? null : step.key);
                    }}
                    style={{
                      display: "flex", flexDirection: "column", alignItems: "center",
                      cursor: "pointer", minWidth: 60, position: "relative",
                      zIndex: 2,
                    }}
                  >
                    {/* The Circle */}
                    <div style={{
                      width: 48, height: 48,
                      borderRadius: "50%",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: state === "completed" ? 20 : 18,
                      fontFamily: C.sans,
                      position: "relative",
                      transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
                      transform: isSelected ? "scale(1.12)" : "scale(1)",
                      ...getCircleStyle(state),
                    }}>
                      {/* Inner content */}
                      {state === "completed" && (
                        <span style={{ animation: "pipelineCheckPop 0.4s ease", color: "#fff", fontWeight: 800 }}>✓</span>
                      )}
                      {state === "failed" && <span style={{ color: "#fff", fontWeight: 800 }}>✗</span>}
                      {state === "running" && (
                        <div style={{
                          width: 18, height: 18,
                          border: `2.5px solid ${C.runGlow}40`,
                          borderTopColor: C.runGlow,
                          borderRadius: "50%",
                          animation: "pipelineSpin 0.8s linear infinite",
                        }} />
                      )}
                      {(state === "idle" || state === "pending" || state === "skipped") && (
                        <span style={{ fontSize: 16 }}>{step.icon}</span>
                      )}

                      {/* Completion time badge */}
                      {log?.time_sec && state === "completed" && (
                        <div style={{
                          position: "absolute", bottom: -3, right: -3,
                          background: C.completed, color: "#fff",
                          fontSize: 8, fontWeight: 700, fontFamily: C.mono,
                          padding: "1px 4px", borderRadius: 6,
                          boxShadow: `0 2px 6px ${C.completed}40`,
                        }}>
                          {log.time_sec}s
                        </div>
                      )}
                    </div>

                    {/* Label */}
                    <span style={{
                      marginTop: 8, fontSize: 10, fontWeight: 600,
                      fontFamily: C.sans, textAlign: "center",
                      lineHeight: 1.2, maxWidth: 70,
                      color: state === "completed" ? C.completed
                        : state === "failed" ? C.failed
                        : state === "running" ? C.runGlow
                        : C.textDim,
                      transition: "color 0.3s",
                    }}>
                      {step.shortLabel}
                    </span>

                    {/* Step number */}
                    <span style={{
                      fontSize: 8, fontFamily: C.mono,
                      color: C.textDim, marginTop: 2,
                    }}>
                      {i + 1}/{PIPELINE_STEPS.length}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Overall Progress Bar ───────────────────────────────── */}
          <div style={{
            height: 5, background: C.surfaceBg, borderRadius: 3,
            overflow: "hidden", marginBottom: 18,
          }}>
            <div style={{
              height: "100%", borderRadius: 3,
              width: `${status.progress || 0}%`,
              transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
              background: failedCount > 0
                ? `linear-gradient(90deg, ${C.completed}, ${C.failed})`
                : isRunning
                  ? `linear-gradient(90deg, ${C.completed}, ${C.running})`
                  : C.completed,
              boxShadow: isRunning ? `0 0 10px ${C.accent}30` : "none",
            }} />
          </div>

          {/* ── Expanded Step Detail Panel ─────────────────────────── */}
          {selectedStep && (
            <StepDetailPanel
              step={PIPELINE_STEPS.find(s => s.key === selectedStep)}
              state={getStepState(selectedStep)}
              log={getStepLog(selectedStep)}
              onDiagnose={onDiagnose}
            />
          )}

          {/* ── Currently Running Step Detail ──────────────────────── */}
          {isRunning && currentStep && !selectedStep && (
            <div style={{
              background: `${C.accent}08`,
              border: `1px solid ${C.accent}20`,
              borderRadius: 10, padding: 14,
              animation: "pipelineFadeIn 0.3s ease",
              marginBottom: 14,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <div style={{
                  width: 7, height: 7, borderRadius: "50%",
                  background: C.running,
                  animation: "pipelinePulse 2s infinite",
                }} />
                <span style={{ color: C.runGlow, fontSize: 12, fontWeight: 700, fontFamily: C.sans }}>
                  {PIPELINE_STEPS.find(s => s.key === currentStep)?.label || currentStep}
                </span>
                <span style={{ color: C.textDim, fontSize: 10, fontFamily: C.mono }}>
                  running...
                </span>
              </div>
              <div style={{ color: C.textMuted, fontSize: 10, fontFamily: C.mono }}>
                Step {PIPELINE_STEPS.findIndex(s => s.key === currentStep) + 1} of {PIPELINE_STEPS.length}
                {" · "}Click the circle above for details when complete
              </div>
            </div>
          )}

          {/* ── Results (when done) ────────────────────────────────── */}
          {isDone && status.best_algorithm && (
            <div style={{
              background: `${C.completed}08`,
              border: `1px solid ${C.completed}20`,
              borderRadius: 10, padding: 14,
              display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10,
              animation: "pipelineFadeIn 0.4s ease",
              marginBottom: 14,
            }}>
              <ResultStat label="Best Algorithm" value={status.best_algorithm} color={C.completed} />
              <ResultStat label="Accuracy" value={status.best_accuracy ? `${(status.best_accuracy * 100).toFixed(1)}%` : "—"} color={C.compGlow} />
              <ResultStat label="Problem Type" value={status.problem_type?.replace("binary_", "")} color={C.textMuted} />
              <ResultStat label="Total Time" value={`${Math.round(totalTime)}s`} color={C.textMuted} />
            </div>
          )}

          {/* ── Step Summary Table ─────────────────────────────────── */}
          {stepsLog.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{
                color: C.textDim, fontSize: 9, fontFamily: C.mono,
                textTransform: "uppercase", letterSpacing: 0.5,
                marginBottom: 8, fontWeight: 600,
              }}>
                Execution Log
              </div>
              <div style={{
                background: C.surfaceBg, borderRadius: 8,
                border: `1px solid ${C.border}`,
                overflow: "hidden",
              }}>
                {stepsLog.map((log: any, i: number) => (
                  <div key={i}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStep(selectedStep === log.step ? null : log.step);
                    }}
                    style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "9px 14px",
                      borderBottom: i < stepsLog.length - 1 ? `1px solid ${C.border}` : "none",
                      cursor: "pointer",
                      transition: "background 0.15s",
                      background: selectedStep === log.step ? `${C.accent}08` : "transparent",
                    }}
                    onMouseOver={e => {
                      if (selectedStep !== log.step) {
                        (e.currentTarget as HTMLElement).style.background = `${C.accent}05`;
                      }
                    }}
                    onMouseOut={e => {
                      if (selectedStep !== log.step) {
                        (e.currentTarget as HTMLElement).style.background = "transparent";
                      }
                    }}
                  >
                    <span style={{
                      width: 5, height: 5, borderRadius: "50%",
                      background: log.status === "completed" ? C.completed : C.failed,
                      flexShrink: 0,
                    }} />
                    <span style={{
                      color: C.text, fontSize: 11, fontFamily: C.mono,
                      flex: 1,
                    }}>
                      {log.step}
                    </span>
                    {log.message && (
                      <span style={{ color: C.skipped, fontSize: 9, fontFamily: C.mono }}>
                        {log.message}
                      </span>
                    )}
                    <span style={{
                      color: log.status === "completed" ? C.completed : C.failed,
                      fontSize: 10, fontFamily: C.mono, minWidth: 45, textAlign: "right",
                    }}>
                      {log.time_sec}s
                    </span>
                    {log.status === "failed" && onDiagnose && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onDiagnose?.(log.job_id); }}
                        style={{
                          padding: "2px 8px", borderRadius: 4,
                          background: `${C.failed}12`, border: `1px solid ${C.failed}25`,
                          color: C.failed, fontSize: 9, fontFamily: C.mono,
                          cursor: "pointer", fontWeight: 600,
                        }}
                      >
                        Diagnose
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}


// ── Step Detail Panel ──────────────────────────────────────────────────
function StepDetailPanel({ step, state, log, onDiagnose }: any) {
  if (!step) return null;

  const borderColor = state === "completed" ? C.completed
    : state === "failed" ? C.failed
    : state === "running" ? C.running
    : C.border;

  return (
    <div style={{
      background: C.surfaceBg,
      border: `1px solid ${borderColor}35`,
      borderLeft: `3px solid ${borderColor}`,
      borderRadius: 10, padding: 14, marginBottom: 14,
      animation: "pipelineFadeIn 0.25s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 18 }}>{step.icon}</span>
        <div>
          <div style={{ color: C.text, fontSize: 13, fontWeight: 700, fontFamily: C.sans }}>
            {step.label}
          </div>
          <div style={{
            color: borderColor, fontSize: 10, fontFamily: C.mono,
            fontWeight: 600, textTransform: "uppercase",
          }}>
            {state}
          </div>
        </div>
      </div>

      {log && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 8 }}>
          <div>
            <div style={{ color: C.textDim, fontSize: 9, fontFamily: C.mono }}>Duration</div>
            <div style={{ color: C.text, fontSize: 13, fontWeight: 600, fontFamily: C.mono }}>{log.time_sec}s</div>
          </div>
          <div>
            <div style={{ color: C.textDim, fontSize: 9, fontFamily: C.mono }}>Job ID</div>
            <div style={{ color: C.textMuted, fontSize: 10, fontFamily: C.mono }}>{log.job_id?.slice(0, 12)}...</div>
          </div>
          <div>
            <div style={{ color: C.textDim, fontSize: 9, fontFamily: C.mono }}>Status</div>
            <div style={{ color: borderColor, fontSize: 13, fontWeight: 600, fontFamily: C.mono }}>
              {log.status === "completed" ? "✓ Done" : "✗ Failed"}
            </div>
          </div>
        </div>
      )}

      {log?.error && (
        <div style={{
          marginTop: 10, padding: 10, borderRadius: 8,
          background: `${C.failed}08`, border: `1px solid ${C.failed}20`,
        }}>
          <div style={{ color: C.failed, fontSize: 10, fontWeight: 600, fontFamily: C.mono, marginBottom: 4 }}>
            Error
          </div>
          <div style={{ color: C.textMuted, fontSize: 10, fontFamily: C.mono, lineHeight: 1.5, wordBreak: "break-word" }}>
            {log.error}
          </div>
          {onDiagnose && log.job_id && (
            <button
              onClick={() => onDiagnose(log.job_id)}
              style={{
                marginTop: 8, padding: "5px 12px", borderRadius: 6,
                background: C.accent, color: "#fff", border: "none",
                fontSize: 10, fontWeight: 600, fontFamily: C.mono,
                cursor: "pointer",
              }}
            >
              🔬 AI Diagnose This Failure
            </button>
          )}
        </div>
      )}

      {state === "running" && (
        <div style={{
          marginTop: 10, padding: 10, borderRadius: 8,
          background: `${C.running}08`, border: `1px solid ${C.running}20`,
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{
            width: 12, height: 12,
            border: `2px solid ${C.runGlow}40`,
            borderTopColor: C.runGlow,
            borderRadius: "50%",
            animation: "pipelineSpin 0.8s linear infinite",
          }} />
          <span style={{ color: C.runGlow, fontSize: 11, fontFamily: C.mono }}>
            Pipeline executing in Kedro subprocess...
          </span>
        </div>
      )}
    </div>
  );
}


// ── Result Stat ────────────────────────────────────────────────────────
function ResultStat({ label, value, color }: any) {
  return (
    <div>
      <div style={{ color: C.textDim, fontSize: 9, fontFamily: C.mono, marginBottom: 3 }}>{label}</div>
      <div style={{ color, fontSize: 13, fontWeight: 700, fontFamily: C.sans }}>{value || "—"}</div>
    </div>
  );
}


// ── Circle Styles ──────────────────────────────────────────────────────
function getCircleStyle(state: string) {
  switch (state) {
    case "completed":
      return {
        background: `linear-gradient(135deg, ${C.completed}, ${C.compGlow})`,
        color: "#fff", fontWeight: 800,
        boxShadow: `0 3px 16px ${C.completed}25`,
        border: `2px solid ${C.completed}`,
      };
    case "failed":
      return {
        background: `linear-gradient(135deg, ${C.failed}, ${C.failGlow})`,
        color: "#fff", fontWeight: 800, fontSize: 18,
        boxShadow: `0 3px 16px ${C.failed}25`,
        border: `2px solid ${C.failed}`,
      };
    case "running":
      return {
        background: `${C.running}12`,
        border: `2px solid ${C.running}`,
        animation: "pipelinePulse 2s infinite",
        boxShadow: `0 0 16px ${C.running}25`,
      };
    case "pending":
      return {
        background: C.surfaceBg,
        border: `2px dashed ${C.connector}`,
        opacity: 0.6,
      };
    case "skipped":
      return {
        background: `${C.skipped}10`,
        border: `2px solid ${C.skipped}35`,
      };
    default: // idle
      return {
        background: C.surfaceBg,
        border: `2px solid ${C.connector}`,
      };
  }
}


// ── Format seconds to m:ss ─────────────────────────────────────────────
function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}