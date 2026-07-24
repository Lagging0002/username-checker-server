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
    <rect x="2" y="2" width="20" height="20" rx="5" fill="none" stroke="white" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="4" fill="none" stroke="white" stroke-width="1.8"/>
    <circle cx="17.5" cy="6.5" r="1.2" fill="white"/>
  </svg>`,
  TikTok: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.26 8.26 0 004.83 1.56V6.82a4.85 4.85 0 01-1.06-.13z" fill="white"/>
  </svg>`,
  Snapchat: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12.065 1.5c2.547.006 5.116 1.51 6.232 4.03.337.766.41 1.553.41 2.36 0 .46-.027.92-.047 1.38.073.04.155.057.24.057.31 0 .68-.167 1.05-.167.38 0 .76.16.76.55 0 .55-.73.94-1.17 1.13-.133.057-.293.107-.42.183-.197.113-.27.28-.207.517.447 1.64 1.643 2.34 2.707 2.49.173.023.25.103.25.22 0 .433-1.1.953-2.363 1.107-.1.357-.15.71-.493.713-.22 0-.44-.087-.657-.087-.27 0-.523.097-.743.21-.547.28-1.127.437-1.733.437-.31 0-.62-.04-.92-.137-.43-.133-.777-.37-1.163-.54-.3-.13-.617-.2-.927-.2-.31 0-.623.07-.923.2-.383.17-.727.403-1.153.537-.303.097-.617.14-.93.14-.607 0-1.187-.157-1.737-.44-.22-.113-.473-.207-.74-.207-.217 0-.437.09-.657.09-.34-.003-.39-.356-.49-.713C3.85 14.903 2.75 14.383 2.75 13.95c0-.117.077-.197.25-.22 1.063-.15 2.26-.85 2.707-2.49.063-.24-.01-.403-.207-.517-.127-.077-.287-.127-.42-.183C4.637 10.353 3.91 9.96 3.91 9.41c0-.39.38-.55.76-.55.37 0 .74.167 1.05.167.083 0 .167-.017.24-.057-.02-.46-.047-.92-.047-1.38 0-.807.073-1.593.41-2.36C7.45 2.997 9.52 1.494 12.065 1.5z" fill="white"/>
  </svg>`,
};

// ── Platform decorative corner art ──────────────────────────────────────────
const DECOS = {
  Roblox: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <rect x="95" y="5" width="75" height="75" fill="#1e1e2e" rx="6" transform="rotate(18 132 42)" opacity="0.95"/>
  <rect x="95" y="5" width="75" height="75" fill="none" stroke="#444" stroke-width="1.2" rx="6" transform="rotate(18 132 42)"/>
  <rect x="111" y="20" width="43" height="43" fill="#111" rx="3" transform="rotate(18 132 42)"/>
  <rect x="135" y="95" width="55" height="55" fill="#1a1a2a" rx="5" transform="rotate(-10 162 122)" opacity="0.9"/>
  <rect x="135" y="95" width="55" height="55" fill="none" stroke="#333" stroke-width="1" rx="5" transform="rotate(-10 162 122)"/>
  <rect x="148" y="108" width="29" height="29" fill="#0d0d1a" rx="2" transform="rotate(-10 162 122)"/>
  <rect x="50" y="15" width="38" height="38" fill="#181828" rx="4" transform="rotate(28 69 34)" opacity="0.85"/>
  <rect x="59" y="24" width="20" height="20" fill="#0a0a18" rx="2" transform="rotate(28 69 34)"/>
  <rect x="160" y="18" width="26" height="26" fill="#1c1c2c" rx="3" transform="rotate(-15 173 31)" opacity="0.7"/>
  <rect x="167" y="25" width="12" height="12" fill="#0d0d1c" rx="1" transform="rotate(-15 173 31)"/>
</svg>`,
  Discord: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="130" cy="60" rx="55" ry="65" fill="#5865F2" opacity="0.12"/>
    <path d="M70 30 C70 30 55 45 55 75 C55 90 60 102 60 115 C65 117 75 120 90 120 C105 120 115 117 120 115 C120 102 125 90 125 75 C125 45 110 30 90 30 Z" fill="#5865F2" opacity="0.25"/>
    <circle cx="78" cy="85" r="9" fill="#23272A" opacity="0.9"/>
    <circle cx="102" cy="85" r="9" fill="#23272A" opacity="0.9"/>
    <path d="M75 105 Q90 115 105 105" stroke="#5865F2" fill="none" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
    <circle cx="130" cy="30" r="8" fill="#5865F2" opacity="0.2"/>
  </svg>`,
  TikTok: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
    <rect x="20" y="10" width="100" height="160" rx="18" fill="#111" stroke="#FF0050" stroke-width="1.5" opacity="0.5"/>
    <rect x="35" y="35" width="70" height="12" rx="4" fill="#FF0050" opacity="0.6"/>
    <rect x="35" y="58" width="50" height="12" rx="4" fill="#69C9D0" opacity="0.6"/>
    <rect x="35" y="81" width="60" height="12" rx="4" fill="#FF0050" opacity="0.4"/>
    <rect x="35" y="104" width="40" height="12" rx="4" fill="#69C9D0" opacity="0.4"/>
    <circle cx="155" cy="80" r="12" fill="#FF0050" opacity="0.1" stroke="#FF0050" stroke-width="1.5"/>
    <path d="M151 80 L157 77 L157 83 Z" fill="#FF0050" opacity="0.5"/>
  </svg>`,
  Instagram: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="ig-deco-bg" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:#f09433;stop-opacity:0.3"/>
        <stop offset="100%" style="stop-color:#bc1888;stop-opacity:0.3"/>
      </linearGradient>
      <linearGradient id="ig-deco-ring" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:#f09433"/>
        <stop offset="100%" style="stop-color:#bc1888"/>
      </linearGradient>
    </defs>
    <rect x="40" y="20" width="120" height="120" rx="28" fill="url(#ig-deco-bg)"/>
    <rect x="40" y="20" width="120" height="120" rx="28" fill="none" stroke="url(#ig-deco-ring)" stroke-width="2" opacity="0.5"/>
    <circle cx="100" cy="80" r="30" fill="none" stroke="url(#ig-deco-ring)" stroke-width="5" opacity="0.7"/>
    <circle cx="127" cy="53" r="8" fill="url(#ig-deco-ring)" opacity="0.7"/>
  </svg>`,
  Snapchat: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
    <path d="M90 20 C120 20 148 40 148 75 C148 92 142 106 142 120 C149 123 162 127 162 136 C162 144 153 147 145 148 C142 157 139 166 131 167 C126 168 121 163 112 162 C105 160 97 165 85 166 C73 165 65 160 58 162 C49 163 44 168 39 167 C31 166 28 157 25 148 C17 147 8 144 8 136 C8 127 21 123 28 120 C28 106 22 92 22 75 C22 40 60 20 90 20Z" fill="#FFFC00" opacity="0.2"/>
    <path d="M90 25 C118 25 143 44 143 76 C143 92 137 105 137 118 C143 121 155 124 155 132 C155 139 147 142 140 143 C137 151 134 159 127 160 C122 161 118 157 110 156 C103 154 96 159 85 160 C74 159 67 154 60 156 C52 157 48 161 43 160 C36 159 33 151 30 143 C23 142 15 139 15 132 C15 124 27 121 33 118 C33 105 27 92 27 76 C27 44 62 25 90 25Z" fill="none" stroke="#FFFC00" stroke-width="2" opacity="0.4"/>
  </svg>`,
};

// ── Theme configs ────────────────────────────────────────────────────────────
const CFG = {
  Roblox: {
    accent:     '#CCCCCC',
    secondary:  '#999999',
    bg:         '#0e0e18',
    bgCard:     '#13131f',
    border:     '#252535',
    glow:       '#888888',
    textMuted:  'rgba(180,180,210,0.5)',
    numCols:    4,
    outerBorder:'#252535',
  },
  Discord: {
    accent:     '#5865F2',
    secondary:  '#7289DA',
    bg:         '#080814',
    bgCard:     '#0d0d1e',
    border:     '#1e1e3a',
    glow:       '#5865F2',
    textMuted:  'rgba(185,187,190,0.7)',
    numCols:    4,
    outerBorder:'#1e1e3a',
  },
  Instagram: {
    accent:     '#E1306C',
    secondary:  '#F77737',
    bg:         '#100818',
    bgCard:     '#160c1e',
    border:     '#3a1040',
    glow:       '#C13584',
    textMuted:  'rgba(255,200,220,0.5)',
    numCols:    4,
    outerBorder:'#3a0f4a',
  },
  TikTok: {
    accent:     '#FF0050',
    secondary:  '#69C9D0',
    bg:         '#100008',
    bgCard:     '#160010',
    border:     '#3a0018',
    glow:       '#FF0050',
    textMuted:  'rgba(255,200,200,0.5)',
    numCols:    4,
    outerBorder:'#3a0020',
  },
  Snapchat: {
    accent:     '#FFFC00',
    secondary:  '#FFF59D',
    bg:         '#0e0e00',
    bgCard:     '#141400',
    border:     '#3a3a00',
    glow:       '#FFFC00',
    textMuted:  'rgba(255,255,180,0.5)',
    numCols:    4,
    outerBorder:'#3a3a00',
  },
};

function genScanId() {
  return '#' + (Math.floor(Math.random() * 900000) + 100000);
}

function buildHTML(platform, names, timeStr, count, durationMs) {
  const cfg    = CFG[platform]  || CFG.Roblox;
  const svg    = SVGS[platform] || SVGS.Roblox;
  const deco   = DECOS[platform]|| DECOS.Roblox;
  const scanId = genScanId();
  const isRoblox = platform === 'Roblox';

  const parts    = (timeStr || '').split(' - ');
  const dateDisp = parts[1] || timeStr;
  const dur      = durationMs ? (durationMs / 1000).toFixed(3) + 's' : '0.312s';

  // Split into N columns
  const numCols = cfg.numCols || 3;
  const colSize = Math.ceil(names.length / numCols);
  const columns = [];
  for (let i = 0; i < numCols; i++) {
    columns.push(names.slice(i * colSize, (i + 1) * colSize));
  }

  // Name item — bullet dot for Roblox, checkmark circle for others
  const nameItem = isRoblox
    ? (n) => `<div class="ni"><span class="ni-dot"></span><span>${n}</span></div>`
    : (n) => `<div class="ni">
        <svg class="ni-check" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="9" fill="${cfg.accent}22" stroke="${cfg.accent}" stroke-width="1.5"/>
          <path d="M6 10l3 3 5-6" stroke="${cfg.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${n}</span>
      </div>`;

  const col = (arr) => arr.length
    ? `<div class="ncol">${arr.map(nameItem).join('')}</div>`
    : '';

  // Roblox-specific glow: very subtle white, no colour
  const glowOpacity   = isRoblox ? '0.06' : '0.18';
  const glowOpacity2  = isRoblox ? '0.03' : '0.08';
  const borderColor   = isRoblox ? 'rgba(255,255,255,0.12)' : cfg.border;
  const alineGradient = isRoblox
    ? `linear-gradient(90deg,transparent,rgba(255,255,255,0.35),rgba(200,200,200,0.2),rgba(255,255,255,0.35),transparent)`
    : `linear-gradient(90deg,transparent,${cfg.accent},${cfg.secondary},${cfg.accent},transparent)`;

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=Orbitron:wght@700;900&family=Inter:wght@400;500;600;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:740px;background:transparent;font-family:'Inter',sans-serif;padding:0}

.card{
  background:${cfg.bg};
  border-radius:0;
  border:2px solid ${cfg.outerBorder || cfg.border};
  overflow:hidden;
  box-shadow:
    inset 0 0 60px ${cfg.glow}08,
    0 0 40px ${cfg.glow}22;
  position:relative;
}
.card::after{
  content:'';position:absolute;inset:0;
  background:repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(255,255,255,.006) 3px,rgba(255,255,255,.006) 4px);
  pointer-events:none;z-index:0;
}

.aline{height:2px;background:${alineGradient};opacity:${isRoblox ? '0.6' : '0.9'}}
.aline-b{height:1px;background:${alineGradient};opacity:${isRoblox ? '0.3' : '0.5'}}

/* Corner brackets */
.cb{position:absolute;width:14px;height:14px;border-color:${cfg.accent};border-style:solid;opacity:${isRoblox ? '0.3' : '0.55'};z-index:5}
.cb-tl{top:10px;left:10px;border-width:2px 0 0 2px}
.cb-tr{top:10px;right:10px;border-width:2px 2px 0 0}
.cb-bl{bottom:10px;left:10px;border-width:0 0 2px 2px}
.cb-br{bottom:10px;right:10px;border-width:0 2px 2px 0}

/* Header */
.hdr{
  position:relative;padding:22px 22px 18px;
  background:linear-gradient(135deg,${cfg.bg} 0%,${cfg.bgCard} 50%,${cfg.accent}05 100%);
  border-bottom:1px solid ${borderColor};
  overflow:hidden;min-height:130px;
}
.hdr-glow{
  position:absolute;top:-60px;right:-60px;
  width:280px;height:280px;
  background:radial-gradient(circle,${cfg.glow}${isRoblox ? '0a' : '20'} 0%,transparent 65%);
  pointer-events:none;
}
.hdr-deco{position:absolute;top:-8px;right:-8px;width:210px;height:210px;opacity:${isRoblox ? '0.7' : '0.4'};pointer-events:none}
.hdr-inner{position:relative;z-index:2;display:flex;align-items:flex-start;gap:15px}

.logo-box{
  width:64px;height:64px;border-radius:14px;
  background:${isRoblox ? 'rgba(255,255,255,0.06)' : cfg.accent + '18'};
  border:1.5px solid ${isRoblox ? 'rgba(255,255,255,0.2)' : cfg.accent + '44'};
  display:flex;align-items:center;justify-content:center;padding:12px;flex-shrink:0;
  box-shadow:${isRoblox ? '0 0 20px rgba(255,255,255,0.08)' : '0 0 25px ' + cfg.glow + '35'};
}
.logo-box svg{width:40px;height:40px}

.hdr-txt{flex:1;min-width:0}
.plat-name{
  font-family:'Orbitron',monospace;font-size:28px;font-weight:900;
  color:#fff;letter-spacing:2px;line-height:1;
  text-shadow:${isRoblox ? 'none' : '0 0 25px ' + cfg.glow + '77'};
  margin-bottom:2px;
}
.hdr-sub{
  font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:700;
  color:${isRoblox ? 'rgba(200,200,220,0.6)' : cfg.accent};
  letter-spacing:3px;text-transform:uppercase;
  margin-bottom:9px;
}
.hdr-desc{font-size:12.5px;color:${cfg.textMuted};line-height:1.55}
.hdr-desc .hl{color:${isRoblox ? '#FFFFFF' : cfg.accent};font-weight:700}

.count-badge{
  flex-shrink:0;display:flex;flex-direction:column;align-items:center;
  justify-content:center;text-align:center;
  background:${isRoblox ? 'rgba(255,255,255,0.05)' : cfg.accent + '12'};
  border:1.5px solid ${isRoblox ? 'rgba(255,255,255,0.18)' : cfg.accent + '44'};
  border-radius:12px;padding:12px 16px;min-width:108px;
  box-shadow:${isRoblox ? '0 0 15px rgba(255,255,255,0.05)' : '0 0 25px ' + cfg.glow + '22'};
}
.cb-ring{width:36px;height:36px;margin:0 auto 7px}
.cb-num{
  font-family:'Orbitron',monospace;font-size:32px;font-weight:900;
  color:${cfg.accent};line-height:1;
  text-shadow:${isRoblox ? 'none' : '0 0 25px ' + cfg.glow + '99'};
}
.cb-lbl{
  font-size:8px;font-weight:700;letter-spacing:1.5px;
  color:${isRoblox ? 'rgba(200,200,220,0.6)' : cfg.accent};
  text-transform:uppercase;opacity:0.8;margin-top:4px;line-height:1.3;
}

/* Sections */
.sec{
  margin:12px 16px;
  background:${cfg.bgCard};border:1px solid ${borderColor};
  border-radius:10px;overflow:hidden;
}
.sec-hdr{
  display:flex;align-items:center;gap:9px;
  padding:10px 14px;border-bottom:1px solid ${borderColor};
  background:rgba(255,255,255,.02);
}
.sec-hdr-ico{width:16px;height:16px;flex-shrink:0}
.sec-hdr-txt{
  font-family:'Rajdhani',sans-serif;font-size:10.5px;font-weight:700;
  letter-spacing:2.5px;color:rgba(255,255,255,.4);text-transform:uppercase;flex:1;
}
.sec-hdr-dots{color:${cfg.accent};font-size:12px;letter-spacing:2px;opacity:.45}
.avail-badge{
  display:flex;align-items:center;gap:4px;
  background:${isRoblox ? 'rgba(255,255,255,0.08)' : cfg.accent + '15'};
  border:1px solid ${isRoblox ? 'rgba(255,255,255,0.2)' : cfg.accent + '40'};
  border-radius:20px;padding:3px 9px;
  font-size:8.5px;font-weight:700;color:${cfg.accent};
  letter-spacing:1px;text-transform:uppercase;margin-left:6px;
}
.avail-dot{
  width:5px;height:5px;border-radius:50%;
  background:${cfg.accent};
  box-shadow:${isRoblox ? 'none' : '0 0 5px ' + cfg.glow};
}

/* Summary rows */
.sr{
  display:flex;align-items:center;padding:9px 14px;
  border-bottom:1px solid ${borderColor}66;gap:10px;
}
.sr:last-child{border-bottom:none}
.sr-ico{width:14px;height:14px;flex-shrink:0;opacity:.5}
.sr-lbl{font-size:12.5px;color:rgba(255,255,255,.38);font-weight:500;width:82px;flex-shrink:0}
.sr-val{font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;color:${cfg.accent};letter-spacing:.5px}

/* Name grid */
.ngrid{padding:10px 11px;display:flex;gap:6px}
.ncol{flex:1;display:flex;flex-direction:column;gap:3px}

/* Roblox bullet style */
.ni{
  display:flex;align-items:center;gap:6px;
  padding:${isRoblox ? '4px 8px' : '5px 8px'};
  border-radius:5px;
  background:rgba(255,255,255,.025);
  border:1px solid ${isRoblox ? 'rgba(255,255,255,0.06)' : borderColor + '77'};
}
.ni-dot{
  width:6px;height:6px;border-radius:50%;
  background:${cfg.accent};flex-shrink:0;
  opacity:${isRoblox ? '0.7' : '1'};
}
.ni-check{width:13px;height:13px;flex-shrink:0}
.ni span{
  font-family:'Rajdhani',sans-serif;
  font-size:${isRoblox ? '12.5px' : '13px'};
  font-weight:500;color:rgba(255,255,255,.8);letter-spacing:.3px;
}

/* Footer */
.ftr{
  background:rgba(0,0,0,.4);border-top:1px solid ${borderColor};
  padding:11px 16px;display:grid;grid-template-columns:1fr 1fr 1fr 1fr;
}
.fi{
  display:flex;flex-direction:column;align-items:center;gap:3px;
  padding:0 8px;border-right:1px solid ${borderColor};text-align:center;
}
.fi:last-child{border-right:none}
.fi-top{display:flex;align-items:center;gap:4px}
.fi-ico{width:12px;height:12px;opacity:.4}
.fi-lbl{font-size:8px;font-weight:700;letter-spacing:1.5px;color:rgba(255,255,255,.25);text-transform:uppercase}
.fi-val{font-family:'Rajdhani',sans-serif;font-size:12.5px;font-weight:700;color:${cfg.accent};letter-spacing:.8px}
</style>
</head><body>
<div class="card">
  <div style="position:absolute;top:10px;left:10px;width:16px;height:16px;border-top:2px solid ${cfg.accent};border-left:2px solid ${cfg.accent};opacity:0.4;z-index:5"></div>
<div style="position:absolute;top:10px;right:10px;width:16px;height:16px;border-top:2px solid ${cfg.accent};border-right:2px solid ${cfg.accent};opacity:0.4;z-index:5"></div>
<div style="position:absolute;bottom:10px;left:10px;width:16px;height:16px;border-bottom:2px solid ${cfg.accent};border-left:2px solid ${cfg.accent};opacity:0.4;z-index:5"></div>
<div style="position:absolute;bottom:10px;right:10px;width:16px;height:16px;border-bottom:2px solid ${cfg.accent};border-right:2px solid ${cfg.accent};opacity:0.4;z-index:5"></div>
  <div class="aline"></div>

  <!-- HEADER -->
  <div class="hdr">
    <div class="hdr-glow"></div>
    <div class="hdr-deco">${deco}</div>
    <div class="hdr-inner">
      <div class="logo-box">${svg}</div>
      <div class="hdr-txt">
        <div class="plat-name">${platform.toUpperCase()}</div>
        <div class="hdr-sub">Username Checker Results</div>
        <div class="hdr-desc">
          A scan on <span class="hl">${platform}</span> completed
          and found <span class="hl">${count} available username${count!==1?'s':''}</span>.
        </div>
      </div>
      <div class="count-badge">
        <svg class="cb-ring" viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="20" r="17" fill="${cfg.accent}${isRoblox ? '10' : '18'}" stroke="${cfg.accent}" stroke-width="2"/>
          <path d="M12 20l5 5 11-10" stroke="${cfg.accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <div class="cb-num">${count}</div>
        <div class="cb-lbl">AVAILABLE<br>USERNAMES</div>
      </div>
    </div>
  </div>

  <!-- SESSION SUMMARY -->
  <div class="sec">
    <div class="sec-hdr">
      <svg class="sec-hdr-ico" viewBox="0 0 24 24" fill="none">
        <rect x="5" y="3" width="14" height="18" rx="2" stroke="${cfg.accent}" stroke-width="1.5" fill="${cfg.accent}15"/>
        <line x1="9" y1="8" x2="15" y2="8" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="9" y1="12" x2="13" y2="12" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="9" y1="16" x2="15" y2="16" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <span class="sec-hdr-txt">Session Summary</span>
    </div>
    <div class="sr">
      <svg class="sr-ico" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="7" height="7" rx="1" fill="${cfg.accent}"/>
        <rect x="14" y="3" width="7" height="7" rx="1" fill="${cfg.accent}" opacity=".6"/>
        <rect x="3" y="14" width="7" height="7" rx="1" fill="${cfg.accent}" opacity=".6"/>
        <rect x="14" y="14" width="7" height="7" rx="1" fill="${cfg.accent}" opacity=".4"/>
      </svg>
      <span class="sr-lbl">Platform</span>
      <span class="sr-val">${platform}</span>
    </div>
    <div class="sr">
      <svg class="sr-ico" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="4" stroke="${cfg.accent}" stroke-width="1.5"/>
        <path d="M5 20c0-3.866 3.134-7 7-7s7 3.134 7 7" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <span class="sr-lbl">Found</span>
      <span class="sr-val">${count} username${count!==1?'s':''}</span>
    </div>
    <div class="sr">
      <svg class="sr-ico" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="${cfg.accent}" stroke-width="1.5"/>
        <path d="M12 7v5l3 3" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <span class="sr-lbl">Checked at</span>
      <span class="sr-val">${timeStr}</span>
    </div>
  </div>

  <!-- AVAILABLE USERNAMES -->
  <div class="sec">
    <div class="sec-hdr">
      <svg class="sec-hdr-ico" viewBox="0 0 24 24" fill="none">
        <circle cx="9" cy="7" r="3" stroke="${cfg.accent}" stroke-width="1.5"/>
        <circle cx="15" cy="7" r="3" stroke="${cfg.accent}" stroke-width="1.5" opacity=".6"/>
        <path d="M3 20c0-3 2.686-5 6-5s6 2 6 5" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M16 15c2.5.5 5 2 5 5" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>
      </svg>
      <span class="sec-hdr-txt">Available Usernames</span>
      <span class="sec-hdr-dots">•••</span>
      <div class="avail-badge">
        <div class="avail-dot"></div>
        ALL AVAILABLE
      </div>
    </div>
    <div class="ngrid">
      ${columns.map(c => col(c)).join('')}
    </div>
  </div>

  <!-- FOOTER -->
  <div class="aline-b"></div>
  <div class="ftr">
    <div class="fi">
      <div class="fi-top">
        <svg class="fi-ico" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="${cfg.accent}" stroke-width="1.5"/>
          <circle cx="12" cy="12" r="3" fill="${cfg.accent}"/>
        </svg>
        <span class="fi-lbl">Scan ID</span>
      </div>
      <span class="fi-val">${scanId}</span>
    </div>
    <div class="fi">
      <div class="fi-top">
        <svg class="fi-ico" viewBox="0 0 24 24" fill="none">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="${cfg.accent}" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>
        <span class="fi-lbl">Duration</span>
      </div>
      <span class="fi-val">${dur}</span>
    </div>
    <div class="fi">
      <div class="fi-top">
        <svg class="fi-ico" viewBox="0 0 24 24" fill="none">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="${cfg.accent}" stroke-width="1.5"/>
          <path d="M9 12l2 2 4-4" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="fi-lbl">Status</span>
      </div>
      <span class="fi-val">COMPLETED</span>
    </div>
    <div class="fi">
      <div class="fi-top">
        <svg class="fi-ico" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="18" rx="2" stroke="${cfg.accent}" stroke-width="1.5"/>
          <line x1="3" y1="9" x2="21" y2="9" stroke="${cfg.accent}" stroke-width="1.5"/>
          <line x1="8" y1="2" x2="8" y2="6" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="16" y1="2" x2="16" y2="6" stroke="${cfg.accent}" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <span class="fi-lbl">Date</span>
      </div>
      <span class="fi-val">${dateDisp}</span>
    </div>
  </div>
  <div class="aline"></div>
</div>
</body></html>`;
}

// ── Post PNG to Discord webhook ──────────────────────────────────────────────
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
    return res.status(400).json({ error: 'Missing required fields: webhookUrl, names[]' });
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      args:            chromium.args,
      defaultViewport: { width: 740, height: 1400 },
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

    const cardH = await page.evaluate(() => {
      const card = document.querySelector('.card');
      return card ? card.scrollHeight + 40 : 1200;
    });
    await page.setViewport({ width: 740, height: cardH });

    const screenshot = await page.screenshot({ type: 'png', fullPage: true });
    await browser.close();
    browser = null;

    const result = await postToWebhook(webhookUrl, screenshot, pingMessage || null);
    console.log(`[generate] platform=${platform} names=${names.length} discord=${result.status}`);

    res.json({ success: true, discordStatus: result.status });

  } catch (err) {
    if (browser) await browser.close().catch(() => {});
    console.error('[generate error]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── /health (keep-alive for UptimeRobot) ────────────────────────────────────
app.get('/health', (_, res) => res.json({ ok: true, uptime: process.uptime() }));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Username Checker image server on :${PORT}`));
