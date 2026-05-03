import { useState, useRef, useEffect } from "react";

const TIPS = [
  "Use at least 16 characters — length beats complexity.",
  "Combine unrelated words: 'thunder-desk-moon-42' is strong.",
  "Never reuse passwords across sites — one breach exposes all.",
  "Use a password manager (Bitwarden, 1Password) to remember them.",
  "Enable 2FA everywhere, especially on email and banking.",
  "Avoid using names, birthdays, or dictionary words alone.",
  "A passphrase of 4+ random words is both strong and memorable.",
  "Check your email on HaveIBeenPwned.com too.",
];

async function sha1(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

async function checkPassword(password) {
  const hash = await sha1(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "Add-Padding": "true" },
  });

  if (!response.ok) throw new Error("API request failed");

  const text = await response.text();
  const lines = text.split("\r\n");

  for (const line of lines) {
    const [lineSuffix, count] = line.split(":");
    if (lineSuffix === suffix) {
      return { breached: true, count: parseInt(count, 10), hash, prefix };
    }
  }
  return { breached: false, count: 0, hash, prefix };
}

function StrengthBar({ password }) {
  const getStrength = (pw) => {
    if (!pw) return { score: 0, label: "", color: "transparent" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 16) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { score, label: "Very weak", color: "#E24B4A" };
    if (score === 2) return { score, label: "Weak", color: "#EF9F27" };
    if (score === 3) return { score, label: "Fair", color: "#BA7517" };
    if (score === 4) return { score, label: "Strong", color: "#1D9E75" };
    return { score: 5, label: "Very strong", color: "#0F6E56" };
  };

  const { score, label, color } = getStrength(password);
  if (!password) return null;

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              height: 3,
              flex: 1,
              borderRadius: 2,
              background: i <= score ? color : "rgba(255,255,255,0.12)",
              transition: "background 0.3s ease",
            }}
          />
        ))}
      </div>
      <span style={{ fontSize: 11, color, fontFamily: "'Space Mono', monospace", letterSpacing: "0.05em" }}>
        {label}
      </span>
    </div>
  );
}

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (value === 0) { setDisplay(0); return; }
    let start = null;
    const duration = 1200;
    const animate = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(eased * value));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
      else setDisplay(value);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value]);

  return <span>{display.toLocaleString()}</span>;
}

export default function App() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | result | error
  const [result, setResult] = useState(null);
  const [tipIndex, setTipIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((i) => (i + 1) % TIPS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCheck = async () => {
    if (!password.trim()) return;
    setStatus("loading");
    setResult(null);
    try {
      const data = await checkPassword(password);
      setResult(data);
      setStatus("result");
    } catch (e) {
      setErrorMsg("Could not reach the API. Check your connection and try again.");
      setStatus("error");
    }
  };

  const handleReset = () => {
    setPassword("");
    setStatus("idle");
    setResult(null);
    setErrorMsg("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const isBreached = result?.breached;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Syne:wght@400;600;800&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #080B10;
          min-height: 100vh;
          font-family: 'Syne', sans-serif;
        }

        .wrap {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 2rem 1rem;
          position: relative;
          overflow: hidden;
        }

        .bg-grid {
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none;
          z-index: 0;
        }

        .glow-orb {
          position: fixed;
          width: 600px;
          height: 600px;
          border-radius: 50%;
          filter: blur(120px);
          pointer-events: none;
          z-index: 0;
          opacity: 0.18;
        }

        .card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 520px;
          background: rgba(255,255,255,0.03);
          border: 0.5px solid rgba(255,255,255,0.1);
          border-radius: 20px;
          padding: 2.5rem;
          backdrop-filter: blur(12px);
        }

        .label-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 2rem;
        }

        .logo-mark {
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, #E24B4A, #7F77DD);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
        }

        .app-title {
          font-size: 15px;
          font-weight: 600;
          color: rgba(255,255,255,0.9);
          letter-spacing: 0.02em;
        }

        .app-sub {
          font-size: 11px;
          color: rgba(255,255,255,0.35);
          font-family: 'Space Mono', monospace;
          letter-spacing: 0.05em;
        }

        .heading {
          font-size: 32px;
          font-weight: 800;
          color: #fff;
          line-height: 1.15;
          margin-bottom: 0.5rem;
        }

        .subheading {
          font-size: 13px;
          color: rgba(255,255,255,0.4);
          line-height: 1.6;
          margin-bottom: 2rem;
          font-family: 'Space Mono', monospace;
        }

        .input-wrap {
          position: relative;
          margin-bottom: 0.5rem;
        }

        .pw-input {
          width: 100%;
          background: rgba(255,255,255,0.05);
          border: 0.5px solid rgba(255,255,255,0.12);
          border-radius: 10px;
          padding: 14px 48px 14px 16px;
          font-size: 15px;
          font-family: 'Space Mono', monospace;
          color: #fff;
          letter-spacing: 0.05em;
          outline: none;
          transition: border-color 0.2s;
          -webkit-text-security: none;
        }

        .pw-input:focus {
          border-color: rgba(255,255,255,0.3);
        }

        .pw-input::placeholder {
          color: rgba(255,255,255,0.2);
          letter-spacing: 0.02em;
          font-family: 'Syne', sans-serif;
        }

        .toggle-btn {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: rgba(255,255,255,0.3);
          font-size: 16px;
          padding: 4px;
          line-height: 1;
          transition: color 0.2s;
        }

        .toggle-btn:hover { color: rgba(255,255,255,0.7); }

        .check-btn {
          width: 100%;
          margin-top: 1rem;
          padding: 14px;
          background: #fff;
          color: #080B10;
          border: none;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 700;
          font-family: 'Syne', sans-serif;
          letter-spacing: 0.04em;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.15s;
        }

        .check-btn:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .check-btn:active:not(:disabled) { transform: scale(0.98); }
        .check-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        .loading-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 2rem 0;
          gap: 16px;
        }

        .spinner {
          width: 36px;
          height: 36px;
          border: 2px solid rgba(255,255,255,0.1);
          border-top-color: rgba(255,255,255,0.8);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        .loading-text {
          font-size: 12px;
          font-family: 'Space Mono', monospace;
          color: rgba(255,255,255,0.35);
          letter-spacing: 0.08em;
        }

        .result-card {
          border-radius: 12px;
          padding: 1.5rem;
          margin-top: 0;
          animation: fadeUp 0.4s ease;
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .result-card.safe {
          background: rgba(29,158,117,0.1);
          border: 0.5px solid rgba(29,158,117,0.3);
        }

        .result-card.breached {
          background: rgba(226,75,74,0.1);
          border: 0.5px solid rgba(226,75,74,0.3);
        }

        .result-icon {
          font-size: 32px;
          margin-bottom: 8px;
          display: block;
        }

        .result-title {
          font-size: 20px;
          font-weight: 800;
          margin-bottom: 6px;
        }

        .result-title.safe { color: #1D9E75; }
        .result-title.breached { color: #E24B4A; }

        .result-desc {
          font-size: 13px;
          color: rgba(255,255,255,0.5);
          line-height: 1.6;
          font-family: 'Space Mono', monospace;
        }

        .breach-count {
          display: flex;
          align-items: baseline;
          gap: 6px;
          margin: 1rem 0 0.5rem;
        }

        .count-num {
          font-size: 42px;
          font-weight: 800;
          color: #E24B4A;
          line-height: 1;
        }

        .count-label {
          font-size: 12px;
          color: rgba(255,255,255,0.4);
          font-family: 'Space Mono', monospace;
          letter-spacing: 0.05em;
        }

        .hash-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,0.05);
          border: 0.5px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          padding: 6px 10px;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          color: rgba(255,255,255,0.3);
          margin-top: 1rem;
          word-break: break-all;
        }

        .hash-prefix { color: #7F77DD; }

        .tip-box {
          margin-top: 1.5rem;
          padding: 1rem 1.25rem;
          background: rgba(255,255,255,0.03);
          border: 0.5px solid rgba(255,255,255,0.07);
          border-radius: 10px;
          display: flex;
          gap: 10px;
          align-items: flex-start;
        }

        .tip-icon { font-size: 14px; flex-shrink: 0; margin-top: 2px; }

        .tip-text {
          font-size: 12px;
          color: rgba(255,255,255,0.35);
          font-family: 'Space Mono', monospace;
          line-height: 1.6;
          transition: opacity 0.4s;
        }

        .reset-btn {
          width: 100%;
          margin-top: 1rem;
          padding: 12px;
          background: transparent;
          color: rgba(255,255,255,0.4);
          border: 0.5px solid rgba(255,255,255,0.1);
          border-radius: 10px;
          font-size: 13px;
          font-family: 'Syne', sans-serif;
          cursor: pointer;
          transition: all 0.2s;
        }

        .reset-btn:hover {
          color: rgba(255,255,255,0.8);
          border-color: rgba(255,255,255,0.25);
        }

        .privacy-note {
          margin-top: 1.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 11px;
          color: rgba(255,255,255,0.2);
          font-family: 'Space Mono', monospace;
        }

        .error-box {
          background: rgba(226,75,74,0.08);
          border: 0.5px solid rgba(226,75,74,0.2);
          border-radius: 10px;
          padding: 1rem;
          margin-top: 1rem;
          font-size: 12px;
          color: rgba(226,75,74,0.8);
          font-family: 'Space Mono', monospace;
          line-height: 1.6;
          animation: fadeUp 0.3s ease;
        }
      `}</style>

      <div className="wrap">
        <div className="bg-grid" />
        <div
          className="glow-orb"
          style={{
            background: isBreached === true ? "#E24B4A" : isBreached === false ? "#1D9E75" : "#7F77DD",
            top: "-200px",
            left: "-200px",
          }}
        />
        <div
          className="glow-orb"
          style={{ background: "#1D9E75", bottom: "-200px", right: "-200px", opacity: 0.1 }}
        />

        <div className="card">
          <div className="label-row">
            <div className="logo-mark">🔐</div>
            <div>
              <div className="app-title">Breach Checker</div>
              <div className="app-sub">POWERED BY HAVEIBEENPWNED</div>
            </div>
          </div>

          {status === "idle" || status === "loading" || status === "error" ? (
            <>
              <div className="heading">Has your password<br />been leaked?</div>
              <div className="subheading">
                Your password never leaves your browser — only a partial hash is sent.
              </div>

              <div className="input-wrap">
                <input
                  ref={inputRef}
                  className="pw-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter a password to check..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && status !== "loading" && handleCheck()}
                  autoFocus
                />
                <button
                  className="toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  title={showPassword ? "Hide" : "Show"}
                >
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>

              <StrengthBar password={password} />

              {status === "loading" ? (
                <div className="loading-wrap">
                  <div className="spinner" />
                  <div className="loading-text">CHECKING AGAINST 800M+ BREACHES...</div>
                </div>
              ) : (
                <button
                  className="check-btn"
                  onClick={handleCheck}
                  disabled={!password.trim()}
                >
                  CHECK PASSWORD
                </button>
              )}

              {status === "error" && (
                <div className="error-box">⚠ {errorMsg}</div>
              )}
            </>
          ) : (
            <>
              <div
                className={`result-card ${isBreached ? "breached" : "safe"}`}
              >
                <span className="result-icon">{isBreached ? "🚨" : "✅"}</span>
                <div className={`result-title ${isBreached ? "breached" : "safe"}`}>
                  {isBreached ? "Password Compromised" : "Not Found in Breaches"}
                </div>

                {isBreached ? (
                  <>
                    <div className="breach-count">
                      <span className="count-num">
                        <AnimatedNumber value={result.count} />
                      </span>
                      <span className="count-label">times seen in data breaches</span>
                    </div>
                    <div className="result-desc">
                      This exact password appears in known breach databases. Attackers use these lists in credential stuffing attacks. Change it everywhere you've used it — now.
                    </div>
                  </>
                ) : (
                  <div className="result-desc">
                    This password wasn't found in any known breach. That's good — but keep it unique across all your accounts and store it in a password manager.
                  </div>
                )}

                <div className="hash-pill">
                  SHA-1: <span className="hash-prefix">{result.hash.slice(0, 5)}</span>{result.hash.slice(5).slice(0, 15)}...
                  <span style={{ marginLeft: 4, color: "rgba(255,255,255,0.15)" }}>only prefix sent →</span>
                </div>
              </div>

              <div className="tip-box">
                <span className="tip-icon">💡</span>
                <div className="tip-text">{TIPS[tipIndex]}</div>
              </div>

              <button className="reset-btn" onClick={handleReset}>
                ← Check another password
              </button>
            </>
          )}

          <div className="privacy-note">
            🔒 k-anonymity model · your password never leaves this page
          </div>
        </div>
      </div>
    </>
  );
}
