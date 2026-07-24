const express   = require('express');
const puppeteer = require('puppeteer-core');
const chromium  = require('@sparticuz/chromium');
const https     = require('https');
const http      = require('http');

const app = express();
app.use(express.json({ limit: '10mb' }));

// ── Platform SVG logos ───────────────────────────────────────────────────────
const SVGS = {
  Roblox: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="14" width="72" height="72" fill="white" rx="8"/>
    <rect x="30" y="30" width="40" height="40" fill="#111" rx="4"/>
  </svg>`,
  Discord: `<svg viewBox="0 0 71 55" xmlns="http://www.w3.org/2000/svg">
    <path d="M60.1 4.9C55.6 2.8 50.7 1.3 45.7.4c-.6 1.1-1.3 2.6-1.8 3.8C38.2 3.4 32.7 3.4 27.4 4.2 26.9 3.1 26.2 1.6 25.6.5 20.3 1.3 15.4 2.8 10.9 4.9 1.6 18.7-1 32.1.3 45.4c6.1 4.5 11.9 7.2 17.7 9l2.1-3.5c-1.9-.7-3.8-1.6-5.5-2.7l1.3-1c10.6 5.1 22.1 5.1 32.6 0l1.3 1c-1.7 1-3.6 1.9-5.5 2.6l2.1 3.5c5.8-1.8 11.6-4.5 17.7-9C65.2 32.1 69.2 18.7 60.1 4.9zM23.7 37.3c-3.5 0-6.3-3.2-6.3-7.2s2.8-7.2 6.3-7.2 6.4 3.2 6.3 7.2c0 4-2.8 7.2-6.3 7.2zm23.6 0c-3.5 0-6.3-3.2-6.3-7.2s2.8-7.2 6.3-7.2 6.4 3.2 6.3 7.2c0 4-2.7 7.2-6.3 7.2z" fill="white"/>
  </svg>`,
  Instagram: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="ig" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#f09433"/><stop offset="25%" style="stop-color:#e6683c"/>
      <stop offset="50%" style="stop-color:#dc2743"/><stop offset="75%" style="stop-color:#cc2366"/>
      <stop offset="100%" style="stop-color:#bc1888"/>
    </linearGradient></defs>
    <rect width="24" height="24" rx="6" fill="url(#ig)"/>
    <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="4.5" fill="none" stroke="white" stroke-width="1.8"/>
    <circle cx="17.5" cy="6.5" r="1.3" fill="white"/>
  </svg>`,
  TikTok: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.26 8.26 0 004.83 1.56V6.82a4.85 4.85 0 01-1.06-.13z" fill="white"/>
  </svg>`,
  Snapchat: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12.065 1.5c2.547.006 5.116 1.51 6.232 4.03.337.766.41 1.553.41 2.36 0 .46-.027.92-.047 1.38.073.04.155.057.24.057.31 0 .68-.167 1.05-.167.38 0 .76.16.76.55 0 .55-.73.94-1.17 1.13-.133.057-.293.107-.42.183-.197.113-.27.28-.207.517.447 1.64 1.643 2.34 2.707 2.49.173.023.25.103.25.22 0 .433-1.1.953-2.363 1.107-.1.357-.15.71-.493.713-.22 0-.44-.087-.657-.087-.27 0-.523.097-.743.21-.547.28-1.127.437-1.733.437-.31 0-.62-.04-.92-.137-.43-.133-.777-.37-1.163-.54-.3-.13-.617-.2-.927-.2-.31 0-.623.07-.923.2-.383.17-.727.403-1.153.537-.303.097-.617.14-.93.14-.607 0-1.187-.157-1.737-.44-.22-.113-.473-.207-.74-.207-.217 0-.437.09-.657.09-.34-.003-.39-.356-.49-.713C3.85 14.903 2.75 14.383 2.75 13.95c0-.117.077-.197.25-.22 1.063-.15 2.26-.85 2.707-2.49.063-.24-.01-.403-.207-.517-.127-.077-.287-.127-.42-.183C4.637 10.353 3.91 9.96 3.91 9.41c0-.39.38-.55.76-.55.37 0 .74.167 1.05.167.083 0 .167-.017.24-.057-.02-.46-.047-.92-.047-1.38 0-.807.073-1.593.41-2.36C7.45 2.997 9.52 1.494 12.065 1.5z" fill="white"/>
  </svg>`,
};

// ── Premium theme configs ────────────────────────────────────────────────────
// Inspired by Linear, Vercel, Raycast — restrained, precise, material
const CFG = {
  Roblox: {
    name:      'Roblox',
    accent:    '#FFFFFF',
    accentDim: 'rgba(255,255,255,0.5)',
    glow:      'rgba(255,255,255,0.06)',
    glowStrong:'rgba(255,255,255,0.12)',
    bg:        '#0a0a0f',
    bgCard:    'rgba(255,255,255,0.03)',
    border:    'rgba(255,255,255,0.08)',
    borderCard:'rgba(255,255,255,0.06)',
    text:      'rgba(255,255,255,0.9)',
    textDim:   'rgba(255,255,255,0.4)',
    textMuted: 'rgba(255,255,255,0.25)',
    dot:       'rgba(255,255,255,0.5)',
    numCols:   5,
  },
  Discord: {
    name:      'Discord',
    accent:    '#7983f5',
    accentDim: 'rgba(121,131,245,0.6)',
    glow:      'rgba(88,101,242,0.08)',
    glowStrong:'rgba(88,101,242,0.18)',
    bg:        '#08080f',
    bgCard:    'rgba(88,101,242,0.04)',
    border:    'rgba(121,131,245,0.12)',
    borderCard:'rgba(121,131,245,0.08)',
    text:      'rgba(255,255,255,0.92)',
    textDim:   'rgba(185,190,255,0.55)',
    textMuted: 'rgba(150,155,220,0.35)',
    dot:       '#7983f5',
    numCols:   4,
  },
  Instagram: {
    name:      'Instagram',
    accent:    '#E1306C',
    accentDim: 'rgba(225,48,108,0.6)',
    glow:      'rgba(193,53,132,0.08)',
    glowStrong:'rgba(225,48,108,0.15)',
    bg:        '#0c0608',
    bgCard:    'rgba(225,48,108,0.03)',
    border:    'rgba(225,48,108,0.12)',
    borderCard:'rgba(225,48,108,0.07)',
    text:      'rgba(255,255,255,0.92)',
    textDim:   'rgba(255,180,210,0.55)',
    textMuted: 'rgba(220,150,180,0.35)',
    dot:       '#E1306C',
    numCols:   4,
  },
  TikTok: {
    name:      'TikTok',
    accent:    '#FF2D55',
    accentDim: 'rgba(255,45,85,0.6)',
    glow:      'rgba(255,0,80,0.08)',
    glowStrong:'rgba(255,45,85,0.15)',
    bg:        '#0c0508',
    bgCard:    'rgba(255,45,85,0.03)',
    border:    'rgba(255,45,85,0.12)',
    borderCard:'rgba(255,45,85,0.07)',
    text:      'rgba(255,255,255,0.92)',
    textDim:   'rgba(255,180,190,0.55)',
    textMuted: 'rgba(220,150,160,0.35)',
    dot:       '#FF2D55',
    numCols:   4,
  },
  Snapchat: {
    name:      'Snapchat',
    accent:    '#FFD60A',
    accentDim: 'rgba(255,214,10,0.6)',
    glow:      'rgba(255,214,10,0.07)',
    glowStrong:'rgba(255,214,10,0.14)',
    bg:        '#0c0c06',
    bgCard:    'rgba(255,214,10,0.03)',
    border:    'rgba(255,214,10,0.1)',
    borderCard:'rgba(255,214,10,0.06)',
    text:      'rgba(255,255,255,0.92)',
    textDim:   'rgba(255,240,140,0.55)',
    textMuted: 'rgba(220,210,120,0.35)',
    dot:       '#FFD60A',
    numCols:   4,
  },
};

function genScanId() {
  return '#' + (Math.floor(Math.random() * 900000) + 100000);
}

function buildHTML(platform, names, timeStr, count, durationMs) {
  const c      = CFG[platform] || CFG.Roblox;
  const svg    = SVGS[platform] || SVGS.Roblox;
  const scanId = genScanId();
  const isRblx = platform === 'Roblox';

  const parts    = (timeStr || '').split(' - ');
  const dateDisp = parts[1] || timeStr;
  const dur      = durationMs ? (durationMs / 1000).toFixed(3) + 's' : '—';

  // Column split
  const nc      = c.numCols || 4;
  const colSize = Math.ceil(names.length / nc);
  const cols    = Array.from({ length: nc }, (_, i) =>
    names.slice(i * colSize, (i + 1) * colSize)
  ).filter(col => col.length > 0);

  const nameItem = (n) => `<div class="ni"><span class="nd"></span><span class="nt">${n}</span></div>`;
  const colHTML  = (arr) => `<div class="nc">${arr.map(nameItem).join('')}</div>`;

  // Icon stroke colour for SVGs inside sections
  const ic = c.accentDim;

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=JetBrains+Mono:wght@400;500&display=swap');

*{margin:0;padding:0;box-sizing:border-box;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
html,body{width:760px;background:transparent;font-family:'Inter',system-ui,sans-serif}

/* ── Card shell ─────────────────────────────────────────── */
.card{
  background:${c.bg};
  position:relative;
  overflow:hidden;
  border:1px solid ${c.border};
}

/* ── Background layers ──────────────────────────────────── */
/* Dot grid — very subtle */
.layer-dots{
  position:absolute;inset:0;pointer-events:none;
  background-image:
    radial-gradient(${c.glow.replace('0.06','0.25')} 1px, transparent 1px);
  background-size:28px 28px;
  mask-image:radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
}
/* Ambient glow orb — top right */
.layer-orb-tr{
  position:absolute;pointer-events:none;
  width:500px;height:400px;
  top:-150px;right:-150px;
  background:radial-gradient(ellipse at center, ${c.glowStrong} 0%, transparent 65%);
  filter:blur(0px);
}
/* Ambient glow orb — bottom left */
.layer-orb-bl{
  position:absolute;pointer-events:none;
  width:350px;height:250px;
  bottom:-80px;left:-80px;
  background:radial-gradient(ellipse at center, ${c.glow} 0%, transparent 70%);
}
/* Noise grain — premium material feel */
.layer-noise{
  position:absolute;inset:0;pointer-events:none;
  opacity:0.055;
}

/* ── Accent line ────────────────────────────────────────── */
.aline{
  height:1px;
  background:linear-gradient(90deg,transparent 5%,${c.accent}55 30%,${c.accent}99 50%,${c.accent}55 70%,transparent 95%);
}
.aline-footer{
  height:1px;
  background:linear-gradient(90deg,transparent 5%,${c.border} 30%,${c.border} 70%,transparent 95%);
}

/* ── Header ─────────────────────────────────────────────── */
.hdr{
  position:relative;
  padding:36px 36px 28px;
  display:flex;align-items:flex-start;gap:20px;
}

/* Logo lockup */
.logo-wrap{
  width:60px;height:60px;flex-shrink:0;
  border-radius:14px;
  background:linear-gradient(145deg,rgba(255,255,255,0.07),rgba(255,255,255,0.02));
  border:1px solid rgba(255,255,255,0.1);
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 0 0 1px rgba(255,255,255,0.04),0 8px 24px rgba(0,0,0,0.4);
  padding:11px;
  position:relative;
  overflow:hidden;
}
.logo-wrap::after{
  content:'';position:absolute;inset:0;
  background:linear-gradient(145deg,rgba(255,255,255,0.06),transparent 60%);
}
.logo-wrap svg{width:38px;height:38px;position:relative;z-index:1}

/* Platform text */
.hdr-text{flex:1;min-width:0}
.plat{
  font-size:28px;
  font-weight:800;
  letter-spacing:-0.5px;
  color:${c.text};
  line-height:1.05;
  margin-bottom:3px;
}
.plat-sub{
  font-size:11px;
  font-weight:600;
  letter-spacing:2.5px;
  color:${c.accentDim};
  text-transform:uppercase;
  margin-bottom:10px;
  line-height:1;
}
.plat-desc{
  font-size:13.5px;
  color:${c.textDim};
  font-weight:400;
  line-height:1.5;
  max-width:380px;
}
.plat-desc strong{color:${c.text};font-weight:600}

/* Count badge */
.badge{
  flex-shrink:0;
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  width:110px;
  padding:16px 14px;
  border-radius:14px;
  background:linear-gradient(145deg,rgba(255,255,255,0.04),rgba(255,255,255,0.01));
  border:1px solid ${c.border};
  text-align:center;
  box-shadow:0 0 0 1px rgba(255,255,255,0.02),0 8px 32px rgba(0,0,0,0.3),inset 0 1px 0 rgba(255,255,255,0.06);
}
.badge-ring{
  width:36px;height:36px;margin-bottom:10px;
}
.badge-num{
  font-size:36px;font-weight:800;
  color:${c.accent};
  letter-spacing:-1.5px;
  line-height:1;
  margin-bottom:6px;
}
.badge-lbl{
  font-size:9px;font-weight:600;
  letter-spacing:1.8px;
  color:${c.accentDim};
  text-transform:uppercase;
  line-height:1.4;
}

/* ── Section card ───────────────────────────────────────── */
.sec{
  margin:0 28px 16px;
  border-radius:12px;
  background:${c.bgCard};
  border:1px solid ${c.borderCard};
  overflow:hidden;
  box-shadow:0 1px 0 rgba(255,255,255,0.03),inset 0 0 0 1px rgba(255,255,255,0.02);
  backdrop-filter:blur(4px);
}

/* Section header */
.sec-head{
  display:flex;align-items:center;gap:8px;
  padding:11px 16px;
  border-bottom:1px solid ${c.borderCard};
  background:rgba(255,255,255,0.015);
}
.sec-head-icon{width:14px;height:14px;flex-shrink:0;opacity:0.5}
.sec-head-label{
  font-size:10.5px;font-weight:600;
  letter-spacing:2px;
  color:${c.textMuted};
  text-transform:uppercase;
  flex:1;
}
.sec-head-pill{
  display:flex;align-items:center;gap:5px;
  padding:3px 10px;
  border-radius:99px;
  background:${c.bgCard};
  border:1px solid ${c.borderCard};
  font-size:9.5px;font-weight:600;
  letter-spacing:1px;
  color:${c.accentDim};
  text-transform:uppercase;
}
.pill-dot{
  width:5px;height:5px;border-radius:50%;
  background:${c.accent};
  box-shadow:0 0 6px ${c.accent};
  flex-shrink:0;
}
.sec-head-dots{
  font-size:14px;
  color:${c.textMuted};
  letter-spacing:3px;
  margin-right:4px;
}

/* Summary rows */
.row{
  display:flex;align-items:baseline;
  padding:10px 16px;
  border-bottom:1px solid ${c.borderCard};
  gap:0;
}
.row:last-child{border-bottom:none}
.row-icon-wrap{width:28px;flex-shrink:0;display:flex;align-items:center;padding-top:1px}
.row-icon{width:13px;height:13px;opacity:0.35}
.row-label{
  font-size:13px;font-weight:400;
  color:${c.textMuted};
  width:86px;flex-shrink:0;
}
.row-val{
  font-size:13px;font-weight:500;
  color:${c.text};
  font-variant-numeric:tabular-nums;
}

/* Name grid */
.ngrid{
  display:flex;gap:0;
  padding:14px 16px;
}
.nc{flex:1;display:flex;flex-direction:column;gap:0}
.ni{
  display:flex;align-items:center;gap:8px;
  padding:5px 8px 5px 4px;
}
.nd{
  width:5px;height:5px;border-radius:50%;
  background:${c.dot};
  flex-shrink:0;
  opacity:0.6;
}
.nt{
  font-family:'JetBrains Mono','Fira Mono',monospace;
  font-size:12.5px;font-weight:400;
  color:${c.text};
  opacity:0.82;
  letter-spacing:0;
  white-space:nowrap;
  overflow:hidden;text-overflow:ellipsis;
}

/* ── Footer ─────────────────────────────────────────────── */
.footer{
  display:grid;
  grid-template-columns:repeat(4,1fr);
  padding:14px 28px;
  gap:0;
}
.fi{
  display:flex;flex-direction:column;gap:4px;
  padding:0 16px;
  border-right:1px solid ${c.borderCard};
  align-items:center;text-align:center;
}
.fi:first-child{padding-left:0;align-items:flex-start;text-align:left}
.fi:last-child{border-right:none;padding-right:0;align-items:flex-end;text-align:right}
.fi-label{
  font-size:9px;font-weight:600;
  letter-spacing:1.8px;
  color:${c.textMuted};
  text-transform:uppercase;
  display:flex;align-items:center;gap:5px;
}
.fi-icon{width:10px;height:10px;opacity:0.3}
.fi-val{
  font-family:'JetBrains Mono',monospace;
  font-size:12.5px;font-weight:500;
  color:${c.accent};
  letter-spacing:0.3px;
}

/* Divider */
.divider{
  height:1px;
  margin:0 28px;
  background:${c.borderCard};
  margin-bottom:0;
}
</style>
</head>
<body>
<div class="card">

  <!-- Layers -->
  <div class="layer-dots"></div>
  <div class="layer-orb-tr"></div>
  <div class="layer-orb-bl"></div>
  <!-- SVG noise grain for material feel -->
  <svg class="layer-noise" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" style="position:absolute;inset:0;pointer-events:none">
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="4" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <rect width="100%" height="100%" filter="url(#grain)" opacity="0.055"/>
  </svg>

  <div class="aline"></div>

  <!-- ── HEADER ── -->
  <div class="hdr">
    <div class="logo-wrap">${svg}</div>
    <div class="hdr-text">
      <div class="plat">${platform}</div>
      <div class="plat-sub">Username Checker Results</div>
      <div class="plat-desc">
        A scan on <strong>${platform}</strong> completed and found
        <strong>${count} available username${count !== 1 ? 's' : ''}</strong>.
      </div>
    </div>
    <div class="badge">
      <!-- Checkmark ring -->
      <svg class="badge-ring" viewBox="0 0 36 36" fill="none">
        <circle cx="18" cy="18" r="16" fill="${c.accent}10" stroke="${c.accent}" stroke-width="1.5" opacity="0.7"/>
        <path d="M11 18l5 5 9-9" stroke="${c.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div class="badge-num">${count}</div>
      <div class="badge-lbl">AVAILABLE<br>USERNAMES</div>
    </div>
  </div>

  <!-- ── SESSION SUMMARY ── -->
  <div class="sec">
    <div class="sec-head">
      <svg class="sec-head-icon" viewBox="0 0 24 24" fill="none">
        <rect x="5" y="3" width="14" height="18" rx="2" stroke="${ic}" stroke-width="1.5"/>
        <line x1="9" y1="8" x2="15" y2="8" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="9" y1="12" x2="13" y2="12" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="9" y1="16" x2="15" y2="16" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <span class="sec-head-label">Session Summary</span>
    </div>

    <div class="row">
      <div class="row-icon-wrap">
        <svg class="row-icon" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="7" height="7" rx="1.5" fill="${ic}"/>
          <rect x="14" y="3" width="7" height="7" rx="1.5" fill="${ic}" opacity=".5"/>
          <rect x="3" y="14" width="7" height="7" rx="1.5" fill="${ic}" opacity=".5"/>
          <rect x="14" y="14" width="7" height="7" rx="1.5" fill="${ic}" opacity=".3"/>
        </svg>
      </div>
      <span class="row-label">Platform</span>
      <span class="row-val">${platform}</span>
    </div>

    <div class="row">
      <div class="row-icon-wrap">
        <svg class="row-icon" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="8" r="4" stroke="${ic}" stroke-width="1.5"/>
          <path d="M5 20c0-3.866 3.134-7 7-7s7 3.134 7 7" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <span class="row-label">Found</span>
      <span class="row-val">${count} username${count !== 1 ? 's' : ''}</span>
    </div>

    <div class="row">
      <div class="row-icon-wrap">
        <svg class="row-icon" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="${ic}" stroke-width="1.5"/>
          <path d="M12 7v5l3 3" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <span class="row-label">Checked at</span>
      <span class="row-val">${timeStr}</span>
    </div>
  </div>

  <!-- ── AVAILABLE USERNAMES ── -->
  <div class="sec">
    <div class="sec-head">
      <svg class="sec-head-icon" viewBox="0 0 24 24" fill="none">
        <circle cx="9" cy="7" r="3" stroke="${ic}" stroke-width="1.5"/>
        <circle cx="15" cy="7" r="3" stroke="${ic}" stroke-width="1.5" opacity=".5"/>
        <path d="M3 20c0-3 2.686-5 6-5s6 2 6 5" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M16 15c2 .4 4 1.6 4.5 5" stroke="${ic}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
      </svg>
      <span class="sec-head-label">Available Usernames</span>
      <span class="sec-head-dots">···</span>
      <div class="sec-head-pill">
        <div class="pill-dot"></div>
        All available
      </div>
    </div>
    <div class="ngrid">
      ${cols.map(colHTML).join('')}
    </div>
  </div>

  <!-- ── FOOTER ── -->
  <div class="divider"></div>
  <div class="footer">
    <div class="fi">
      <div class="fi-label">
        <svg class="fi-icon" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="${ic}" stroke-width="1.5"/>
          <circle cx="12" cy="12" r="3" fill="${ic}"/>
        </svg>
        Scan ID
      </div>
      <div class="fi-val">${scanId}</div>
    </div>
    <div class="fi">
      <div class="fi-label">
        <svg class="fi-icon" viewBox="0 0 24 24" fill="none">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="${ic}" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>
        Duration
      </div>
      <div class="fi-val">${dur}</div>
    </div>
    <div class="fi">
      <div class="fi-label">
        <svg class="fi-icon" viewBox="0 0 24 24" fill="none">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="${ic}" stroke-width="1.5"/>
          <path d="M9 12l2 2 4-4" stroke="${ic}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Status
      </div>
      <div class="fi-val">Completed</div>
    </div>
    <div class="fi">
      <div class="fi-label">
        <svg class="fi-icon" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="18" rx="2" stroke="${ic}" stroke-width="1.5"/>
          <line x1="3" y1="9" x2="21" y2="9" stroke="${ic}" stroke-width="1.5"/>
          <line x1="8" y1="2" x2="8" y2="6" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="16" y1="2" x2="16" y2="6" stroke="${ic}" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        Date
      </div>
      <div class="fi-val">${dateDisp}</div>
    </div>
  </div>
  <div class="aline"></div>

</div>
</body></html>`;
}

// ── Post image to Discord webhook ────────────────────────────────────────────
function postToWebhook(webhookUrl, imageBuffer, content) {
  return new Promise((resolve, reject) => {
    const boundary    = '----UCBoundary' + Date.now().toString(16);
    const payloadJson = JSON.stringify({ content: content || null });

    const pre  = Buffer.from([
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="results.png"',
      'Content-Type: image/png', '', '',
    ].join('\r\n'), 'utf8');

    const post = Buffer.from([
      '', `--${boundary}`,
      'Content-Disposition: form-data; name="payload_json"', '',
      payloadJson, `--${boundary}--`, '',
    ].join('\r\n'), 'utf8');

    const body   = Buffer.concat([pre, imageBuffer, post]);
    const parsed = new URL(webhookUrl);

    const req = (parsed.protocol === 'https:' ? https : http).request({
      hostname: parsed.hostname,
      path:     parsed.pathname + parsed.search,
      method:   'POST',
      headers: {
        'Content-Type':   `multipart/form-data; boundary=${boundary}`,
        'Content-Length': body.length,
      },
    }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── /generate ───────────────────────────────────────────────────────────────
app.post('/generate', async (req, res) => {
  const { webhookUrl, platform, names, time, count, pingMessage, durationMs } = req.body;

  if (!webhookUrl || !Array.isArray(names) || names.length === 0) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      args:            chromium.args,
      defaultViewport: { width: 760, height: 1400 },
      executablePath:  await chromium.executablePath(),
      headless:        chromium.headless,
    });

    const page = await browser.newPage();
    const html = buildHTML(
      platform   || 'Roblox',
      names,
      time       || '',
      count      || names.length,
      durationMs || null
    );

    await page.setContent(html, { waitUntil: 'networkidle0' });

    // Size to exact card height — no whitespace below
    const cardH = await page.evaluate(() => {
      const card = document.querySelector('.card');
      return card ? card.scrollHeight : 800;
    });
    await page.setViewport({ width: 760, height: cardH });

    const screenshot = await page.screenshot({
      type:     'png',
      fullPage: false,
      clip:     { x: 0, y: 0, width: 760, height: cardH },
    });

    await browser.close();
    browser = null;

    // Copyable text above the image in Discord
    const namesList  = names.join(', ');
    const pingPrefix = pingMessage ? pingMessage + '\n' : '';
    const msgContent = pingPrefix + `**Available on ${platform}:** ${namesList}`;

    const result = await postToWebhook(webhookUrl, screenshot, msgContent);
    console.log(`[generate] platform=${platform} count=${names.length} discord=${result.status}`);

    res.json({ success: true });

  } catch (err) {
    if (browser) await browser.close().catch(() => {});
    console.error('[generate error]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── /health ──────────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ ok: true, uptime: process.uptime() }));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Server on :${PORT}`));
