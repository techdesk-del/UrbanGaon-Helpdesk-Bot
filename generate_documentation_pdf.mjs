import fs from "fs";
import { execSync } from "child_process";

// 1. Read base64 assets from public folder
const logoB64 = "data:image/png;base64," + fs.readFileSync("public/urbangaon-logo.png").toString("base64");
const iconB64 = "data:image/png;base64," + fs.readFileSync("public/urbangaon-icon.png").toString("base64");

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>UrbanGaon Assist — Complete Web Application & Interactive UI Flow Documentation</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm 12mm 14mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      color: #0f172a;
      background-color: #ffffff;
      line-height: 1.45;
      font-size: 8.8pt;
      margin: 0;
      padding: 0;
    }

    .page-break {
      page-break-after: always;
      break-after: page;
    }

    /* Top Brand Header for Pages */
    .page-top-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1.5px solid #e2e8f0;
      padding-bottom: 7px;
      margin-bottom: 14px;
    }
    .page-top-header .brand-box {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .page-top-header img.logo-mini {
      height: 22px;
      width: auto;
      object-fit: contain;
    }
    .page-top-header .doc-tag {
      font-size: 7.2pt;
      font-weight: 700;
      color: #2563eb;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      padding: 2px 8px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .page-top-header .page-num {
      font-size: 7.5pt;
      color: #64748b;
      font-weight: 600;
    }

    /* Section Headings */
    h1.doc-title {
      font-size: 18pt;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.03em;
      margin: 0 0 6px 0;
      line-height: 1.25;
    }
    h2.section-heading {
      font-size: 12pt;
      font-weight: 800;
      color: #1e293b;
      letter-spacing: -0.02em;
      margin: 0 0 6px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .section-summary {
      font-size: 8.2pt;
      color: #475569;
      margin: 0 0 14px 0;
      line-height: 1.45;
    }

    /* UI Frame Container (Visual Mockup Box) */
    .ui-mockup-frame {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
      margin-bottom: 14px;
      overflow: hidden;
    }
    .mockup-header-bar {
      background: #f1f5f9;
      border-bottom: 1px solid #e2e8f0;
      padding: 6px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .mockup-header-bar .dots {
      display: flex;
      gap: 5px;
    }
    .mockup-header-bar .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }
    .dot-red { background: #ef4444; }
    .dot-yellow { background: #f59e0b; }
    .dot-green { background: #10b981; }
    .mockup-header-bar .url-pill {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 2px 12px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.2pt;
      color: #334155;
    }
    .mockup-header-bar .status-badge {
      font-size: 6.8pt;
      font-weight: 700;
      color: #16a34a;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      padding: 1px 6px;
      border-radius: 4px;
    }
    .mockup-body {
      padding: 16px;
      background: #f8fafc;
    }

    /* Visual Hotspot / Click Highlight */
    .hotspot-glow {
      display: inline-block;
      border: 2px solid #2563eb;
      border-radius: 8px;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.25), 0 3px 10px rgba(37, 99, 235, 0.35);
      position: relative;
    }
    .hotspot-pointer {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #2563eb;
      color: #ffffff;
      font-size: 6.8pt;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    /* Step Timeline & Action Breakdown */
    .action-step-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 12px;
    }
    .action-step-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }
    .action-step-card.active-step {
      border-color: #3b82f6;
      background: #f0f7ff;
    }
    .step-tag {
      display: inline-block;
      font-size: 6.8pt;
      font-weight: 800;
      color: #2563eb;
      background: #dbeafe;
      padding: 1px 6px;
      border-radius: 4px;
      margin-bottom: 4px;
      text-transform: uppercase;
    }
    .action-step-card h4 {
      margin: 0 0 3px 0;
      font-size: 8.2pt;
      font-weight: 700;
      color: #0f172a;
    }
    .action-step-card p {
      margin: 0;
      font-size: 7.4pt;
      color: #475569;
      line-height: 1.4;
    }

    /* Technical Action Details Table */
    table.spec-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.5pt;
      margin-bottom: 12px;
    }
    table.spec-table th {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      padding: 6px 10px;
      border: 1px solid #cbd5e1;
      text-align: left;
    }
    table.spec-table td {
      padding: 6px 10px;
      border: 1px solid #e2e8f0;
      color: #334155;
      vertical-align: top;
    }
    table.spec-table tr:nth-child(even) td {
      background: #f8fafc;
    }

    .code-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.8pt;
      background: #f1f5f9;
      color: #1e293b;
      border: 1px solid #cbd5e1;
      padding: 1px 5px;
      border-radius: 4px;
    }
    .trigger-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 6.8pt;
      font-weight: 700;
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      padding: 1px 6px;
      border-radius: 4px;
    }

    /* Footer */
    .page-footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 6px;
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      font-size: 7.2pt;
      color: #94a3b8;
    }
  </style>
</head>
<body>

  <!-- ==================== PAGE 1: COVER & ARCHITECTURE ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Master Interactive UI Flow Guide</span>
      <span class="page-num">Page 1 of 8</span>
    </div>

    <!-- Banner Box -->
    <div style="background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 1.5px solid #bfdbfe; border-radius: 12px; padding: 22px 26px; margin-bottom: 16px;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
        <img src="${logoB64}" style="height: 48px; width: auto; object-fit: contain;" alt="UrbanGaon Logo" />
        <span style="background: #2563eb; color: #ffffff; font-size: 7.5pt; font-weight: 800; padding: 4px 12px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.05em;">
          Enterprise Production Release
        </span>
      </div>
      <h1 class="doc-title">UrbanGaon Assist — Full Web & UI Workflow Guide</h1>
      <p style="font-size: 9.2pt; color: #1e3a8a; margin: 0; font-weight: 500; line-height: 1.45;">
        Visual step-by-step interactive documentation detailing every button click, UI navigation state, Google Drive ingestion pipeline, and Gemini Vector RAG response across the entire application.
      </p>
    </div>

    <h2 class="section-heading">
      <img src="${iconB64}" style="width: 20px; height: 20px; border-radius: 4px;" alt="UrbanGaon Icon" />
      Platform Core Pillars & Architecture Map
    </h2>
    <p class="section-summary">
      The web application combines Google Drive Cloud Storage, MongoDB Atlas Vector Search, and Google Gemini Generative AI into a unified Enterprise Helpdesk and Knowledge Management system.
    </p>

    <!-- 4 Architectural Pillars Grid -->
    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
      <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-top: 3px solid #2563eb; border-radius: 8px; padding: 12px;">
        <div style="font-size: 7pt; font-weight: 800; color: #2563eb; text-transform: uppercase; margin-bottom: 3px;">Pillar 1</div>
        <div style="font-size: 9pt; font-weight: 800; color: #0f172a; margin-bottom: 4px;">Enterprise Auth</div>
        <p style="font-size: 7.3pt; color: #475569; margin: 0; line-height: 1.35;">Firebase client auth backed by IP rate limiting and session handshake at /api/auth/sync.</p>
      </div>
      <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-top: 3px solid #4f46e5; border-radius: 8px; padding: 12px;">
        <div style="font-size: 7pt; font-weight: 800; color: #4f46e5; text-transform: uppercase; margin-bottom: 3px;">Pillar 2</div>
        <div style="font-size: 9pt; font-weight: 800; color: #0f172a; margin-bottom: 4px;">AI Helpdesk Chat</div>
        <p style="font-size: 7.3pt; color: #475569; margin: 0; line-height: 1.35;">Real-time SSE token streaming powered by Gemini Flash and MongoDB Atlas Vector Similarity search.</p>
      </div>
      <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-top: 3px solid #0891b2; border-radius: 8px; padding: 12px;">
        <div style="font-size: 7pt; font-weight: 800; color: #0891b2; text-transform: uppercase; margin-bottom: 3px;">Pillar 3</div>
        <div style="font-size: 9pt; font-weight: 800; color: #0f172a; margin-bottom: 4px;">Policy Knowledge Base</div>
        <p style="font-size: 7.3pt; color: #475569; margin: 0; line-height: 1.35;">Uploads company PDF policies directly to Google Drive via Service Account and vectorizes text.</p>
      </div>
      <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-top: 3px solid #16a34a; border-radius: 8px; padding: 12px;">
        <div style="font-size: 7pt; font-weight: 800; color: #16a34a; text-transform: uppercase; margin-bottom: 3px;">Pillar 4</div>
        <div style="font-size: 9pt; font-weight: 800; color: #0f172a; margin-bottom: 4px;">HR Escalation</div>
        <p style="font-size: 7.3pt; color: #475569; margin: 0; line-height: 1.35;">Instant WhatsApp escalation with pre-populated message context for personal grievance or exceptions.</p>
      </div>
    </div>

    <!-- Master Flow Diagram -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-bottom: 14px;">
      <div style="font-size: 7.8pt; font-weight: 800; color: #334155; text-transform: uppercase; margin-bottom: 8px;">Master Visual Interaction Flow:</div>
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
        <div style="flex: 1; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; text-align: center;">
          <div style="font-size: 7.5pt; font-weight: 800; color: #2563eb;">① LOGIN PORTAL</div>
          <div style="font-size: 6.8pt; color: #64748b;">Sign in with UrbanGaon ID</div>
        </div>
        <div style="color: #94a3b8; font-weight: 800; font-size: 10pt;">➔</div>
        <div style="flex: 1; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; text-align: center;">
          <div style="font-size: 7.5pt; font-weight: 800; color: #4f46e5;">② DASHBOARD</div>
          <div style="font-size: 6.8pt; color: #64748b;">Helpdesk & Policies Tabs</div>
        </div>
        <div style="color: #94a3b8; font-weight: 800; font-size: 10pt;">➔</div>
        <div style="flex: 1; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; text-align: center;">
          <div style="font-size: 7.5pt; font-weight: 800; color: #0891b2;">③ ASK QUESTION</div>
          <div style="font-size: 6.8pt; color: #64748b;">RAG Vector Search on Drive</div>
        </div>
        <div style="color: #94a3b8; font-weight: 800; font-size: 10pt;">➔</div>
        <div style="flex: 1; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; text-align: center;">
          <div style="font-size: 7.5pt; font-weight: 800; color: #16a34a;">④ RESOLVE / ESCALATE</div>
          <div style="font-size: 6.8pt; color: #64748b;">Instant Answer or WhatsApp HR</div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span>UrbanGaon Assist · Master Architecture Deck</span>
      <span>Page 1 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 2: FLOW 1 - AUTHENTICATION ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Flow 1: Enterprise Authentication</span>
      <span class="page-num">Page 2 of 8</span>
    </div>

    <h2 class="section-heading">Screen 1: Enterprise Sign-In Portal (/login)</h2>
    <p class="section-summary">
      Employees log in via the official UrbanGaon branded login portal. The interface is clean, minimal, and protected with client-side Firebase Auth and server-side sliding-window rate limiting.
    </p>

    <!-- Visual UI Mockup of Login Page -->
    <div class="ui-mockup-frame">
      <div class="mockup-header-bar">
        <div class="dots">
          <div class="dot dot-red"></div>
          <div class="dot dot-yellow"></div>
          <div class="dot dot-green"></div>
        </div>
        <div class="url-pill">https://helpdesk.urbangaon.com/login</div>
        <div class="status-badge">● LIVE PORTAL</div>
      </div>
      <div class="mockup-body" style="display: flex; justify-content: center; padding: 20px;">
        
        <!-- The Login Card -->
        <div style="width: 320px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 22px; box-shadow: 0 10px 25px rgba(0,0,0,0.04); text-align: center;">
          <div style="background: #ffffff; padding: 6px 14px; border: 1px solid #e2e8f0; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 8px;">
            <img src="${logoB64}" style="height: 30px; width: auto;" alt="UrbanGaon" />
          </div>
          <div>
            <span style="display: inline-block; background: #eff6ff; color: #1d4ed8; font-size: 6.8pt; font-weight: 700; padding: 2px 8px; border-radius: 999px; margin-bottom: 4px; border: 1px solid #bfdbfe;">
              Assist Helpdesk
            </span>
          </div>
          <div style="font-size: 7.4pt; color: #64748b; margin-bottom: 14px;">Internal Company Helpdesk · Enterprise Portal</div>

          <!-- Input Fields -->
          <div style="text-align: left; margin-bottom: 10px;">
            <label style="font-size: 7.4pt; font-weight: 700; color: #334155;">Company Email</label>
            <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; font-size: 7.4pt; color: #0f172a; margin-top: 3px;">
              admin@urbangaon.com
            </div>
          </div>
          <div style="text-align: left; margin-bottom: 14px;">
            <label style="font-size: 7.4pt; font-weight: 700; color: #334155;">Password</label>
            <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; font-size: 7.4pt; color: #0f172a; margin-top: 3px;">
              ••••••••••••••••
            </div>
          </div>

          <!-- Highlighted Action Button -->
          <div class="hotspot-glow" style="width: 100%;">
            <div style="background: #2563eb; color: #ffffff; border-radius: 6px; padding: 8px 12px; font-size: 8pt; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px;">
              <span>👉</span> Sign In to UrbanGaon
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- Step Breakdown -->
    <div class="action-step-grid">
      <div class="action-step-card active-step">
        <span class="step-tag">Step 1 · User Action</span>
        <h4>Click "Sign In to UrbanGaon"</h4>
        <p>Employee enters credentials and clicks the primary sign-in button. Local form validation checks format.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 2 · Security Audit</span>
        <h4>Firebase & Rate Limiter Check</h4>
        <p>Calls Firebase Auth and triggers <span class="code-pill">POST /api/auth/sync</span> to verify IP rate limit and log login audit trail.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 3 · System Result</span>
        <h4>Redirect to Main Dashboard</h4>
        <p>On success, session cookie is stored and browser redirects to <span class="code-pill">/</span>. Bad attempts show red error banner.</p>
      </div>
    </div>

    <!-- Detailed Matrix -->
    <table class="spec-table">
      <thead>
        <tr>
          <th>Interactive Control</th>
          <th>Trigger Event</th>
          <th>Underlying Operation</th>
          <th>Screen / State Reaction</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="trigger-pill">Email Input Box</span></td>
          <td><span class="code-pill">onChange</span></td>
          <td>Updates client state <span class="code-pill">setEmail</span></td>
          <td>Displays entered employee email with focus</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Password Input Box</span></td>
          <td><span class="code-pill">onChange</span></td>
          <td>Updates client state <span class="code-pill">setPassword</span></td>
          <td>Masks characters for security</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Sign In Button</span></td>
          <td><span class="code-pill">onSubmit / onClick</span></td>
          <td>Calls <span class="code-pill">signInWithEmailAndPassword()</span></td>
          <td>Button shows loading spinner; redirects to <span class="code-pill">/</span> on success, shows error alert if invalid</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>UrbanGaon Assist · Authentication Workflow</span>
      <span>Page 2 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 3: FLOW 2 - DASHBOARD NAVIGATION ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Flow 2: Dashboard Navigation & Controls</span>
      <span class="page-num">Page 3 of 8</span>
    </div>

    <h2 class="section-heading">Screen 2: Global Navigation & Workspace Layout (/)</h2>
    <p class="section-summary">
      The central interface features an official UrbanGaon branded sidebar, desktop view switchers, conversation history, and direct human escalation via WhatsApp.
    </p>

    <!-- Visual Mockup of Dashboard -->
    <div class="ui-mockup-frame">
      <div class="mockup-header-bar">
        <div class="dots">
          <div class="dot dot-red"></div>
          <div class="dot dot-yellow"></div>
          <div class="dot dot-green"></div>
        </div>
        <div class="url-pill">https://helpdesk.urbangaon.com/</div>
        <div class="status-badge">● DASHBOARD ACTIVE</div>
      </div>
      <div class="mockup-body" style="padding: 12px;">
        
        <!-- Navbar Mockup -->
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <img src="${iconB64}" style="width: 22px; height: 22px; border-radius: 4px;" alt="UrbanGaon" />
            <div>
              <div style="font-size: 8pt; font-weight: 800; color: #0f172a;">UrbanGaon Assist</div>
              <div style="font-size: 6pt; color: #64748b;">a perfect balance · HR & IT Helpdesk</div>
            </div>
          </div>

          <!-- Center Switcher -->
          <div style="display: flex; background: #f1f5f9; padding: 2px; border-radius: 6px; gap: 2px;">
            <span style="background: #ffffff; color: #2563eb; font-size: 6.8pt; font-weight: 700; padding: 3px 8px; border-radius: 5px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">🤖 HR/IT Helpdesk</span>
            <span style="color: #64748b; font-size: 6.8pt; font-weight: 600; padding: 3px 8px;">📖 Policies & Knowledge Base</span>
          </div>

          <!-- WhatsApp Action Button -->
          <div class="hotspot-glow">
            <div style="background: #25d366; color: #ffffff; font-size: 7.2pt; font-weight: 700; padding: 4px 10px; border-radius: 6px; display: flex; align-items: center; gap: 4px;">
              <span>💬</span> 👉 Contact HR
            </div>
          </div>
        </div>

        <!-- Sidebar + Content Preview Box -->
        <div style="display: flex; gap: 10px;">
          <!-- Sidebar Box -->
          <div style="width: 190px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
              <img src="${logoB64}" style="height: 18px; width: auto;" alt="UrbanGaon" />
              <span style="font-size: 5.8pt; font-weight: 700; color: #2563eb; background: #eff6ff; padding: 1px 4px; border-radius: 4px;">Helpdesk</span>
            </div>

            <!-- New Chat Target -->
            <div class="hotspot-glow" style="width: 100%; margin-bottom: 8px;">
              <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 5px 8px; font-size: 7pt; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 4px;">
                <span>➕</span> 👉 New Conversation
              </div>
            </div>

            <div style="font-size: 6.5pt; color: #64748b;">
              <div style="font-weight: 800; text-transform: uppercase; color: #94a3b8; font-size: 5.5pt; margin-bottom: 3px;">History</div>
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; padding: 3px 6px; border-radius: 4px; margin-bottom: 3px; font-weight: 600;">Presales Workflow Guide</div>
              <div style="padding: 3px 6px; color: #475569;">Leave Encashment Policy</div>
            </div>

            <!-- User Footer -->
            <div style="border-top: 1px solid #e2e8f0; padding-top: 6px; margin-top: 10px; display: flex; align-items: center; justify-content: space-between;">
              <span style="font-size: 6.5pt; font-weight: 600; color: #334155;">admin@urbangaon.com</span>
              <div class="hotspot-glow">
                <span style="background: #fee2e2; color: #dc2626; font-size: 6.5pt; font-weight: 700; padding: 2px 5px; border-radius: 4px;">👉 ⏻</span>
              </div>
            </div>
          </div>

          <!-- Main Chat Empty State Box -->
          <div style="flex: 1; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center;">
            <div style="background: #ffffff; padding: 6px 12px; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 6px; box-shadow: 0 2px 5px rgba(0,0,0,0.03);">
              <img src="${logoB64}" style="height: 24px; width: auto;" alt="UrbanGaon" />
            </div>
            <div style="font-size: 8.5pt; font-weight: 800; color: #0f172a; margin-bottom: 2px;">Hi, I'm UrbanGaon Assist 👋</div>
            <div style="font-size: 7pt; color: #64748b; margin-bottom: 10px;">Ask me anything about company policies, presales, and IT guidelines.</div>
            <div style="display: flex; gap: 6px; justify-content: center;">
              <span style="background: #f8fafc; border: 1px solid #cbd5e1; color: #334155; font-size: 6.5pt; padding: 3px 8px; border-radius: 999px; font-weight: 600;">Presales Workflow?</span>
              <span style="background: #f8fafc; border: 1px solid #cbd5e1; color: #334155; font-size: 6.5pt; padding: 3px 8px; border-radius: 999px; font-weight: 600;">Referral Bonus?</span>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- Master Button Breakdown Table -->
    <table class="spec-table">
      <thead>
        <tr>
          <th>Navigation Button</th>
          <th>Location in UI</th>
          <th>Internal Trigger</th>
          <th>What Happens Upon Click</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="trigger-pill">HR/IT Helpdesk Tab</span></td>
          <td>Sidebar & Top Header</td>
          <td><span class="code-pill">setActiveTab("helpdesk")</span></td>
          <td>Switches active view to the conversational AI chat interface; loads active chat session and input bar.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Company Policies Tab</span></td>
          <td>Sidebar & Top Header</td>
          <td><span class="code-pill">setActiveTab("policies")</span></td>
          <td>Switches view to KnowledgeBasePortal; displays official Google Drive policy library and upload modal button.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">+ New Conversation</span></td>
          <td>Sidebar Top</td>
          <td><span class="code-pill">startNewChat()</span></td>
          <td>Clears active message viewport; creates fresh conversation session in state; renders welcome prompt pills.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Contact HR (WhatsApp)</span></td>
          <td>Header Top Right</td>
          <td><span class="code-pill">buildWhatsAppLink()</span></td>
          <td>Launches official HR WhatsApp hotline in a new browser tab with company talent inquiry context.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Sign Out (⏻ Icon)</span></td>
          <td>Sidebar Footer</td>
          <td><span class="code-pill">handleLogout()</span></td>
          <td>Calls Firebase <span class="code-pill">signOut(auth)</span>, flushes authentication tokens, and redirects user to <span class="code-pill">/login</span>.</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>UrbanGaon Assist · Navigation Controls</span>
      <span>Page 3 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 4: FLOW 3 - HELPDESK CHAT & VECTOR RAG ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Flow 3: Helpdesk Chat & Vector RAG Pipeline</span>
      <span class="page-num">Page 4 of 8</span>
    </div>

    <h2 class="section-heading">Screen 3: AI Knowledge Retrieval & Live Streaming (POST /api/chat)</h2>
    <p class="section-summary">
      When an employee asks a question or clicks a suggested prompt, the system performs real-time Vector Search against Google Drive policy PDFs and streams the answer using Gemini Flash.
    </p>

    <!-- Visual UI Mockup of Live Chat Conversation -->
    <div class="ui-mockup-frame">
      <div class="mockup-header-bar">
        <div class="dots">
          <div class="dot dot-red"></div>
          <div class="dot dot-yellow"></div>
          <div class="dot dot-green"></div>
        </div>
        <div class="url-pill">https://helpdesk.urbangaon.com/#chat (Streaming RAG Engine)</div>
        <div class="status-badge">● VECTOR MATCH FOUND</div>
      </div>
      <div class="mockup-body" style="padding: 14px;">
        
        <!-- Conversation Thread -->
        <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px;">
          <!-- User message -->
          <div style="display: flex; justify-content: flex-end; gap: 8px;">
            <div style="background: #4f46e5; color: #ffffff; font-size: 7.6pt; padding: 8px 12px; border-radius: 12px 12px 2px 12px; max-width: 80%;">
              What is the company leave entitlement and encashment policy?
            </div>
            <div style="width: 22px; height: 22px; border-radius: 6px; background: #4f46e5; color: #ffffff; font-size: 7pt; font-weight: 700; display: flex; align-items: center; justify-content: center;">U</div>
          </div>

          <!-- Bot Response with UrbanGaon Icon -->
          <div style="display: flex; justify-content: flex-start; gap: 8px;">
            <img src="${iconB64}" style="width: 22px; height: 22px; border-radius: 6px;" alt="UrbanGaon Bot" />
            <div style="background: #ffffff; border: 1px solid #cbd5e1; color: #1e293b; font-size: 7.4pt; padding: 10px 14px; border-radius: 2px 12px 12px 12px; max-width: 85%; box-shadow: 0 1px 4px rgba(0,0,0,0.03);">
              <div style="font-weight: 800; color: #2563eb; margin-bottom: 4px;">Official UrbanGaon Leave Policy (Verified via Google Drive Ingestion):</div>
              <ul style="margin: 0; padding-left: 14px; line-height: 1.45;">
                <li><strong>Annual Paid Leaves:</strong> 18 days credited per financial year (1.5 days accrued monthly).</li>
                <li><strong>Sick / Casual Leave:</strong> 8 days per annum with medical certificate required for >2 consecutive days.</li>
                <li><strong>Encashment Rule:</strong> Maximum 10 unutilized privileged leaves encashable at year-end.</li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Input Box Mockup -->
        <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          <div style="font-size: 7.4pt; color: #94a3b8; flex: 1;">Ask about company policies, SOPs, presales…</div>
          <div class="hotspot-glow">
            <div style="background: #4f46e5; color: #ffffff; width: 26px; height: 26px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 9pt;">
              ➤
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- Step by Step Workflow Breakdown -->
    <div class="action-step-grid">
      <div class="action-step-card active-step">
        <span class="step-tag">Step 1 · User Action</span>
        <h4>Click Suggestion or Type & Send</h4>
        <p>Employee clicks a suggested pill or types in the textarea and presses <span class="trigger-pill">Enter</span> or clicks <span class="trigger-pill">➤ Send</span>.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 2 · Vector Search</span>
        <h4>Gemini Embeddings & Atlas Vector RAG</h4>
        <p>Prompt is sanitized via <span class="code-pill">lib/sanitizer.js</span>. Vectorized via <span class="code-pill">text-embedding-004</span> and matched against MongoDB policy chunks.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 3 · Response Stream</span>
        <h4>SSE Real-time Token Streaming</h4>
        <p>Verified context injected into system instructions. Gemini 1.5 Flash streams verified answers back token-by-token with zero hallucination.</p>
      </div>
    </div>

    <table class="spec-table">
      <thead>
        <tr>
          <th>User Action / Click</th>
          <th>API Route Invoked</th>
          <th>Internal Pipeline</th>
          <th>Visual UI Result</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="trigger-pill">Click Suggestion Pill</span></td>
          <td>None (Client State)</td>
          <td>Populates input state and sets textarea focus</td>
          <td>Query text appears in input bar ready for 1-click submission</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Click [➤ Send Button]</span></td>
          <td><span class="code-pill">POST /api/chat</span></td>
          <td>Vector RAG match in MongoDB + Gemini 1.5 Flash stream</td>
          <td>Message bubble renders instantly; typing dots pulse; tokens stream live</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>UrbanGaon Assist · Helpdesk & Vector RAG Pipeline</span>
      <span>Page 4 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 5: FLOW 4 - HUMAN HR ESCALATION ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Flow 4: Human HR Escalation & WhatsApp Bridge</span>
      <span class="page-num">Page 5 of 8</span>
    </div>

    <h2 class="section-heading">Screen 4: Intelligent Exception Detection & HR WhatsApp Bridge</h2>
    <p class="section-summary">
      When an employee asks for discretionary exceptions (e.g. personal medical emergency, salary advance, or notice period waiver), UrbanGaon Assist automatically detects the need for human HR and renders a 1-click WhatsApp button inside the response bubble.
    </p>

    <!-- Visual Mockup of WhatsApp Escalation -->
    <div class="ui-mockup-frame">
      <div class="mockup-header-bar">
        <div class="dots">
          <div class="dot dot-red"></div>
          <div class="dot dot-yellow"></div>
          <div class="dot dot-green"></div>
        </div>
        <div class="url-pill">https://helpdesk.urbangaon.com/#chat (Exception Flag: needsHR=true)</div>
        <div class="status-badge" style="color: #15803d; background: #dcfce7; border-color: #86efac;">● HR ESCALATION ACTIVE</div>
      </div>
      <div class="mockup-body" style="padding: 14px;">
        
        <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px;">
          <!-- User grievance -->
          <div style="display: flex; justify-content: flex-end; gap: 8px;">
            <div style="background: #4f46e5; color: #ffffff; font-size: 7.6pt; padding: 8px 12px; border-radius: 12px 12px 2px 12px; max-width: 80%;">
              I need approval for early release from my notice period due to a family medical emergency.
            </div>
            <div style="width: 22px; height: 22px; border-radius: 6px; background: #4f46e5; color: #ffffff; font-size: 7pt; font-weight: 700; display: flex; align-items: center; justify-content: center;">U</div>
          </div>

          <!-- Bot Escalation Message with Dynamic Button -->
          <div style="display: flex; justify-content: flex-start; gap: 8px;">
            <img src="${iconB64}" style="width: 22px; height: 22px; border-radius: 6px;" alt="UrbanGaon Bot" />
            <div style="background: #ffffff; border: 1px solid #cbd5e1; color: #1e293b; font-size: 7.4pt; padding: 10px 14px; border-radius: 2px 12px 12px 12px; max-width: 85%; box-shadow: 0 1px 4px rgba(0,0,0,0.03);">
              <p style="margin: 0 0 8px 0; color: #334155; line-height: 1.45;">
                Standard company policy mandates a 30-day notice period. However, exceptions for emergency medical relief are handled on a case-by-case basis by Human Resources.
              </p>
              
              <!-- Glowing WhatsApp Button -->
              <div class="hotspot-glow">
                <div style="background: #25d366; color: #ffffff; padding: 6px 12px; border-radius: 6px; font-size: 7.4pt; font-weight: 700; display: inline-flex; align-items: center; gap: 5px;">
                  <span>💬</span> 👉 Chat with HR on WhatsApp
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Notification Banner -->
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 6px 10px; display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 7pt; color: #166534; font-weight: 600;">Direct HR Contact Line: +91 99999 99999 (UrbanGaon Talent & People Team)</span>
          <span style="font-size: 6.5pt; background: #dcfce7; color: #15803d; padding: 2px 6px; border-radius: 4px; font-weight: 700;">Zero Typing Required</span>
        </div>

      </div>
    </div>

    <!-- Step by Step Workflow Breakdown -->
    <div class="action-step-grid">
      <div class="action-step-card active-step">
        <span class="step-tag">Step 1 · AI Classification</span>
        <h4>Exception Keyword Detected</h4>
        <p>AI scans query for discretionary topics (exceptions, medical leaves, personal bonuses) and sets internal flag <span class="trigger-pill">needsHR: true</span>.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 2 · Dynamic UI Render</span>
        <h4>WhatsApp Button Displayed</h4>
        <p>Chat bubble dynamically mounts a green WhatsApp call-to-action button containing pre-encoded query URL.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 3 · Human Handoff</span>
        <h4>WhatsApp Web / App Opens</h4>
        <p>Clicking button launches WhatsApp directly targeting the official HR phone number with the employee's query ready to send.</p>
      </div>
    </div>

    <table class="spec-table">
      <thead>
        <tr>
          <th>Button Clicked</th>
          <th>Parameter Passed</th>
          <th>Target Destination</th>
          <th>Outcome</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="trigger-pill">Chat with HR on WhatsApp</span></td>
          <td><span class="code-pill">userMessage</span> + <span class="code-pill">hrNumber</span></td>
          <td><span class="code-pill">https://wa.me/&lt;number&gt;?text=...</span></td>
          <td>Opens chat with HR manager with zero manual typing needed from employee.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Contact HR (Top Header)</span></td>
          <td><span class="code-pill">hrNumber</span></td>
          <td><span class="code-pill">https://wa.me/&lt;number&gt;</span></td>
          <td>Direct general inquiry hotline to UrbanGaon People Operations desk.</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>UrbanGaon Assist · HR WhatsApp Escalation</span>
      <span>Page 5 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 6: FLOW 5 - KNOWLEDGE BASE PORTAL ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Flow 5: Company Policies Knowledge Base</span>
      <span class="page-num">Page 6 of 8</span>
    </div>

    <h2 class="section-heading">Screen 5: Policy Document Library & Drive Sync (/policies)</h2>
    <p class="section-summary">
      The Knowledge Base portal displays all official company policies synced with Google Drive. Employees can filter by category, search in real-time, view the PDF on Google Drive, or upload new policies.
    </p>

    <!-- Visual UI Mockup of Knowledge Base Portal -->
    <div class="ui-mockup-frame">
      <div class="mockup-header-bar">
        <div class="dots">
          <div class="dot dot-red"></div>
          <div class="dot dot-yellow"></div>
          <div class="dot dot-green"></div>
        </div>
        <div class="url-pill">https://helpdesk.urbangaon.com/#policies</div>
        <div class="status-badge">● GOOGLE DRIVE SYNCED</div>
      </div>
      <div class="mockup-body" style="padding: 12px;">
        
        <!-- Top Action Bar -->
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <img src="${iconB64}" style="width: 20px; height: 20px; border-radius: 4px;" alt="UrbanGaon" />
            <div>
              <div style="font-size: 8pt; font-weight: 800; color: #0f172a;">Company Policy Knowledge Base</div>
              <div style="font-size: 6pt; color: #64748b;">Google Drive Cloud Ingestion · Gemini Vector RAG</div>
            </div>
          </div>

          <!-- Upload Click Target -->
          <div class="hotspot-glow">
            <div style="background: #2563eb; color: #ffffff; font-size: 7pt; font-weight: 700; padding: 5px 10px; border-radius: 5px; display: flex; align-items: center; gap: 4px;">
              <span>☁️</span> 👉 Upload Policy PDF
            </div>
          </div>
        </div>

        <!-- Filter & Search Bar -->
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 8px;">
          <div style="display: flex; gap: 3px;">
            <span style="background: #2563eb; color: #ffffff; font-size: 6.2pt; font-weight: 700; padding: 2px 7px; border-radius: 999px;">All (8)</span>
            <span style="background: #ffffff; border: 1px solid #cbd5e1; color: #475569; font-size: 6.2pt; font-weight: 600; padding: 2px 7px; border-radius: 999px;">HR Policy</span>
            <span style="background: #ffffff; border: 1px solid #cbd5e1; color: #475569; font-size: 6.2pt; font-weight: 600; padding: 2px 7px; border-radius: 999px;">Leave & Attendance</span>
            <span style="background: #ffffff; border: 1px solid #cbd5e1; color: #475569; font-size: 6.2pt; font-weight: 600; padding: 2px 7px; border-radius: 999px;">IT Guidelines</span>
          </div>
          <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 8px; font-size: 6.5pt; color: #94a3b8; width: 120px;">
            🔍 Search policies...
          </div>
        </div>

        <!-- Document Table Mockup -->
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;">
          <table style="width: 100%; border-collapse: collapse; font-size: 7pt;">
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569; font-weight: 700;">
              <th style="padding: 5px 8px; text-align: left;">Document Title</th>
              <th style="padding: 5px 8px; text-align: left;">Category</th>
              <th style="padding: 5px 8px; text-align: left;">Drive File ID</th>
              <th style="padding: 5px 8px; text-align: right;">Actions</th>
            </tr>
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 5px 8px; font-weight: 600; color: #0f172a;">📄 UrbanGaon_Presales_Workflow_2026.pdf</td>
              <td style="padding: 5px 8px;"><span style="background: #eff6ff; color: #1d4ed8; padding: 1px 5px; border-radius: 3px;">Operations</span></td>
              <td style="padding: 5px 8px; font-family: monospace; color: #64748b;">1aBcD...9xYz</td>
              <td style="padding: 5px 8px; text-align: right;">
                <span style="color: #2563eb; font-weight: 700; cursor: pointer;">👉 View on Drive 🔗</span>
                <span style="color: #ef4444; margin-left: 8px; cursor: pointer;">👉 🗑️</span>
              </td>
            </tr>
            <tr>
              <td style="padding: 5px 8px; font-weight: 600; color: #0f172a;">📄 UrbanGaon_Employee_Leave_Policy.pdf</td>
              <td style="padding: 5px 8px;"><span style="background: #f0fdf4; color: #166534; padding: 1px 5px; border-radius: 3px;">HR Policy</span></td>
              <td style="padding: 5px 8px; font-family: monospace; color: #64748b;">1gHjK...4vWq</td>
              <td style="padding: 5px 8px; text-align: right;">
                <span style="color: #2563eb; font-weight: 700; cursor: pointer;">👉 View on Drive 🔗</span>
                <span style="color: #ef4444; margin-left: 8px; cursor: pointer;">👉 🗑️</span>
              </td>
            </tr>
          </table>
        </div>

      </div>
    </div>

    <!-- Step by Step Workflow Breakdown -->
    <table class="spec-table">
      <thead>
        <tr>
          <th>Interactive Control</th>
          <th>Trigger Event</th>
          <th>Underlying API / Action</th>
          <th>Immediate UI Result</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="trigger-pill">Category Filter Pills</span></td>
          <td><span class="code-pill">setSelectedCategory(cat)</span></td>
          <td>Client-side document array filter</td>
          <td>Instantly narrows displayed documents to selected category (e.g. Leave & Attendance).</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Search Input Box</span></td>
          <td><span class="code-pill">onInput / onChange</span></td>
          <td>Filters by title/description match</td>
          <td>Dynamically updates document grid in real-time as user types characters.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Upload Policy PDF</span></td>
          <td><span class="code-pill">setShowUploadModal(true)</span></td>
          <td>Opens modal dialog state</td>
          <td>Pops up the interactive PDF Google Drive & Vector Ingestion modal.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">View on Drive 🔗</span></td>
          <td><span class="code-pill">window.open(driveUrl)</span></td>
          <td>Opens Google Drive web preview URL</td>
          <td>Opens the source PDF directly in Google Drive in a secure browser tab.</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">Delete (Trash 🗑️)</span></td>
          <td><span class="code-pill">DELETE /api/documents?id=...</span></td>
          <td>Removes doc metadata & embeddings</td>
          <td>Prompts confirmation; deletes record from MongoDB; refreshes document library.</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>UrbanGaon Assist · Company Policies Knowledge Base</span>
      <span>Page 6 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 7: FLOW 6 - PDF UPLOAD & VECTOR INGESTION ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Flow 6: PDF Upload & Google Drive Ingestion</span>
      <span class="page-num">Page 7 of 8</span>
    </div>

    <h2 class="section-heading">Screen 6: Upload & Ingestion Modal (POST /api/documents/upload)</h2>
    <p class="section-summary">
      Administrators and HR personnel upload policy PDFs directly through the modal. The system validates the file, sends it to Google Drive, extracts the text, and computes Gemini vector embeddings.
    </p>

    <!-- Visual UI Mockup of Upload Modal -->
    <div class="ui-mockup-frame">
      <div class="mockup-header-bar">
        <div class="dots">
          <div class="dot dot-red"></div>
          <div class="dot dot-yellow"></div>
          <div class="dot dot-green"></div>
        </div>
        <div class="url-pill">https://helpdesk.urbangaon.com/#policies?action=upload</div>
        <div class="status-badge">● INGESTION READY</div>
      </div>
      <div class="mockup-body" style="padding: 18px; display: flex; justify-content: center;">
        
        <!-- Modal Dialog Box -->
        <div style="width: 340px; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.08);">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 12px;">
            <div style="font-size: 8.5pt; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 5px;">
              <span>☁️</span> Upload Policy PDF to Drive
            </div>
            <span style="font-size: 8pt; color: #94a3b8; cursor: pointer;">✕</span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;">
            <div>
              <label style="font-size: 7pt; font-weight: 700; color: #334155;">Policy Title</label>
              <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 5px; padding: 5px 8px; font-size: 7pt; color: #0f172a; margin-top: 2px;">
                UrbanGaon_IT_Security_Guidelines_2026.pdf
              </div>
            </div>
            <div>
              <label style="font-size: 7pt; font-weight: 700; color: #334155;">Category</label>
              <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 5px; padding: 5px 8px; font-size: 7pt; color: #0f172a; margin-top: 2px;">
                IT Guidelines
              </div>
            </div>

            <!-- Dropzone -->
            <div style="border: 1.5px dashed #3b82f6; background: #eff6ff; border-radius: 6px; padding: 10px; text-align: center;">
              <div style="font-size: 14pt; margin-bottom: 2px;">📄</div>
              <div style="font-size: 7.4pt; font-weight: 700; color: #1d4ed8;">UrbanGaon_IT_Security_Guidelines_2026.pdf</div>
              <div style="font-size: 6pt; color: #64748b;">1.8 MB · Valid PDF format</div>
            </div>
          </div>

          <!-- Buttons inside Modal -->
          <div style="display: flex; justify-content: flex-end; gap: 6px;">
            <div style="background: #f1f5f9; color: #475569; font-size: 7.2pt; font-weight: 600; padding: 6px 12px; border-radius: 5px;">Cancel</div>
            <div class="hotspot-glow">
              <div style="background: #2563eb; color: #ffffff; font-size: 7.2pt; font-weight: 700; padding: 6px 14px; border-radius: 5px; display: flex; align-items: center; gap: 4px;">
                <span>🚀</span> 👉 Upload & Index Policy
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- 3 Action Step Cards -->
    <div class="action-step-grid">
      <div class="action-step-card active-step">
        <span class="step-tag">Step 1 · File Selection</span>
        <h4>PDF Validation & Magic Bytes</h4>
        <p>System checks magic bytes <span class="trigger-pill">%PDF-</span> via <span class="code-pill">lib/sanitizer.js</span> to block disguised malware or non-PDF files.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 2 · Cloud Storage</span>
        <h4>Google Drive Upload (Service Account)</h4>
        <p>File is streamed to Google Drive API. Drive assigns unique permanent <span class="trigger-pill">fileId</span> and public view link.</p>
      </div>
      <div class="action-step-card">
        <span class="step-tag">Step 3 · Vector Indexing</span>
        <h4>Text Extraction & Gemini Vectors</h4>
        <p><span class="code-pill">pdf-parse</span> extracts raw text; <span class="code-pill">text-embedding-004</span> generates 768-dim vectors; stored in MongoDB Atlas for live Helpdesk search.</p>
      </div>
    </div>

    <table class="spec-table">
      <thead>
        <tr>
          <th>Pipeline Step</th>
          <th>Module Responsible</th>
          <th>What It Executes</th>
          <th>Visual Notification</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="trigger-pill">1. File Selection</span></td>
          <td><span class="code-pill">fileInputRef</span></td>
          <td>Captures File object (max 15MB limit)</td>
          <td>Dropzone turns blue and displays selected filename & size</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">2. Click Upload</span></td>
          <td><span class="code-pill">POST /api/documents/upload</span></td>
          <td>Multipart FormData transmission</td>
          <td>Upload button shows spinning loader; modal fields lock</td>
        </tr>
        <tr>
          <td><span class="trigger-pill">3. Drive + RAG Finish</span></td>
          <td>Google Drive + MongoDB Atlas</td>
          <td>Saves Google Drive link & vector embeddings</td>
          <td>Displays green checkmark "Document uploaded & indexed successfully!"; refreshes table</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>UrbanGaon Assist · Document Upload & Vector Ingestion</span>
      <span>Page 7 of 8</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- ==================== PAGE 8: FLOW 7 & MASTER REFERENCE ==================== -->
  <div>
    <div class="page-top-header">
      <div class="brand-box">
        <img src="${logoB64}" class="logo-mini" alt="UrbanGaon" />
      </div>
      <span class="doc-tag">Master Interactive Button Matrix</span>
      <span class="page-num">Page 8 of 8</span>
    </div>

    <h2 class="section-heading">Master Interactive Button & Click Action Reference</h2>
    <p class="section-summary">
      A comprehensive technical and functional dictionary of every interactive clickable button across all pages in the UrbanGaon Assist platform.
    </p>

    <!-- Master Button Reference Table -->
    <table class="spec-table" style="font-size: 7.2pt;">
      <thead>
        <tr>
          <th style="width: 20%;">Button Name & Icon</th>
          <th style="width: 14%;">UI Location</th>
          <th style="width: 18%;">Trigger Function</th>
          <th style="width: 24%;">API / System Operation</th>
          <th style="width: 24%;">Resulting Screen Action</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>👉 Sign In to UrbanGaon</strong></td>
          <td>/login (Center card)</td>
          <td><span class="code-pill">handleSubmit</span></td>
          <td>Firebase Auth + <span class="code-pill">POST /api/auth/sync</span></td>
          <td>Logs employee into session; redirects to main dashboard.</td>
        </tr>
        <tr>
          <td><strong>🤖 HR/IT Helpdesk Tab</strong></td>
          <td>Sidebar & Top Header</td>
          <td><span class="code-pill">setActiveTab("helpdesk")</span></td>
          <td>Client React view state toggle</td>
          <td>Opens active Helpdesk conversational chat view.</td>
        </tr>
        <tr>
          <td><strong>📖 Company Policies Tab</strong></td>
          <td>Sidebar & Top Header</td>
          <td><span class="code-pill">setActiveTab("policies")</span></td>
          <td>Client React view state toggle</td>
          <td>Opens Knowledge Base table synced with Google Drive.</td>
        </tr>
        <tr>
          <td><strong>➕ New Conversation</strong></td>
          <td>Sidebar (Top button)</td>
          <td><span class="code-pill">startNewChat</span></td>
          <td>Clears React messages array; generates new UUID</td>
          <td>Displays fresh chat greeting with suggestion pills.</td>
        </tr>
        <tr>
          <td><strong>👉 Past Chat Title</strong></td>
          <td>Sidebar (History tree)</td>
          <td><span class="code-pill">selectConversation(id)</span></td>
          <td><span class="code-pill">GET /api/conversations/[id]</span></td>
          <td>Populates full previous transcript in chat window.</td>
        </tr>
        <tr>
          <td><strong>💬 Suggestion Query Pill</strong></td>
          <td>Chat window (Empty state)</td>
          <td><span class="code-pill">setInput(question)</span></td>
          <td>Sets input state; triggers textarea focus</td>
          <td>Text appears in input box ready for 1-click submission.</td>
        </tr>
        <tr>
          <td><strong>➤ Send Message Button</strong></td>
          <td>Chat window (Input footer)</td>
          <td><span class="code-pill">sendMessage</span></td>
          <td><span class="code-pill">POST /api/chat</span> (Gemini + RAG)</td>
          <td>Streams AI verified answer live with policy citations.</td>
        </tr>
        <tr>
          <td><strong>💬 Chat with HR on WhatsApp</strong></td>
          <td>AI response bubble</td>
          <td><span class="code-pill">buildWhatsAppLink</span></td>
          <td>Encodes query to <span class="code-pill">https://wa.me/...</span></td>
          <td>Opens WhatsApp Web or App with HR contact and pre-filled text.</td>
        </tr>
        <tr>
          <td><strong>💬 Contact HR Button</strong></td>
          <td>Top Header (Green pill)</td>
          <td><span class="code-pill">window.open</span></td>
          <td>Opens direct WhatsApp line to HR desk</td>
          <td>Opens official WhatsApp chat with company talent team.</td>
        </tr>
        <tr>
          <td><strong>☁️ Upload Policy PDF</strong></td>
          <td>Policies Top Bar</td>
          <td><span class="code-pill">setShowUploadModal(true)</span></td>
          <td>Opens modal dialog state</td>
          <td>Displays interactive Google Drive & Vector Ingestion modal.</td>
        </tr>
        <tr>
          <td><strong>🚀 Upload & Index Policy</strong></td>
          <td>Inside Upload Modal</td>
          <td><span class="code-pill">handleUpload</span></td>
          <td><span class="code-pill">POST /api/documents/upload</span></td>
          <td>Uploads to Drive, parses PDF text, creates embeddings.</td>
        </tr>
        <tr>
          <td><strong>🔗 View on Drive</strong></td>
          <td>Policy Document Row</td>
          <td><span class="code-pill">window.open(driveUrl)</span></td>
          <td>Opens Google Drive File Viewer</td>
          <td>Displays original PDF file directly in Google Drive.</td>
        </tr>
        <tr>
          <td><strong>🗑️ Delete Document</strong></td>
          <td>Policy Document Row</td>
          <td><span class="code-pill">handleDelete(docId)</span></td>
          <td><span class="code-pill">DELETE /api/documents?id=...</span></td>
          <td>Removes doc from MongoDB and vector index; updates table.</td>
        </tr>
        <tr>
          <td><strong>⏻ Sign Out (Power Icon)</strong></td>
          <td>Sidebar Footer</td>
          <td><span class="code-pill">handleLogout</span></td>
          <td>Firebase <span class="code-pill">signOut(auth)</span></td>
          <td>Terminates user session; redirects instantly to <span class="code-pill">/login</span>.</td>
        </tr>
      </tbody>
    </table>

    <div style="background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 8px; padding: 10px; margin-top: 10px;">
      <div style="font-size: 7.8pt; font-weight: 800; color: #166534; margin-bottom: 2px;">DOCUMENTATION SUMMARY & SDE-3 CERTIFICATION</div>
      <p style="font-size: 7.2pt; color: #14532d; margin: 0; line-height: 1.4;">
        This document represents the complete, official Light Mode workflow guide for UrbanGaon Assist. Every clickable component is mapped with high-visibility interaction badges, API pathways, and real-time screen outcomes for CEO, leadership, and developer review.
      </p>
    </div>

    <div class="page-footer">
      <span>UrbanGaon Assist · Complete Web & UI Flow Documentation</span>
      <span>Page 8 of 8</span>
    </div>
  </div>

</body>
</html>`;

fs.writeFileSync("website_workflow_documentation.html", htmlContent);
console.log("website_workflow_documentation.html updated with clean, unconstrained print layout.");

// 2. Compile to PDF using Microsoft Edge headless
const pdfPath = "d:\\UrbanGaon Helpdesk Bot\\UrbanGaon_Assist_Complete_Web_Workflow_Documentation.pdf";
const htmlPath = "d:\\UrbanGaon Helpdesk Bot\\website_workflow_documentation.html";

console.log("Compiling pristine PDF via Microsoft Edge headless...");
const cmd = `powershell -Command "& 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' --headless --disable-gpu --print-to-pdf='${pdfPath}' '${htmlPath}'"`;
execSync(cmd);

console.log("PDF generation finished! Checking file size...");
const stats = fs.statSync(pdfPath);
console.log("Generated PDF File Size:", stats.size, "bytes");
