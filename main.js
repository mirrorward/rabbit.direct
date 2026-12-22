// ==========================================================================
// RABBITHOLE INTEGRATED CORE ENGINE
// Handles Theme, Matrix Canvas, Interactive Portal, Legacy Tabs,
// Looking Glass Directory rendering, Wishing Well requests, and CLI Terminal connection loop.
// ==========================================================================

// Live reduced-motion preference — always read .matches at call time
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

// Storage can throw (Safari private mode, blocked site data) — never let a
// preference read/write take down the page.
const safeStorage = {
  get(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  initThemeSwitcher();
  initMobileMenu();
  initHeaderScroll();
  initScrollSpy();
  initMatrixRain();
  initPortal();
  initLegacyTabs();
  initTerminal();      // Must initialize terminal before Looking Glass so terminalConnectTo is available
  initLookingGlass();
  initDirectoryFeed(); // Live Looking Glass API + SSE realtime updates
  initWishingWell();
  initRadioPlayer();
  initScrollFallback();
});

/* Mock Server Descriptors Data */
const BURROWS_DATA = [
  {
    name: "alice@wonderland",
    sysop: "Alice Liddell",
    status: "online",
    uptime: "99.8%",
    sparkline: [99.8, 100, 99.7, 99.9, 100, 99.8, 99.9],
    description: "The flagship central sanctuary Burrow. Reconnecting the physical to the rabbit hole.",
    listeners: ["quic", "ws", "telnet", "hotline", "finger", "radio", "nntp"],
    identity: "Ed25519: 7d6cf4a1c5e8b9d2a0e4f3c7b2a95c8e1d0f6a2b5c7d8e9f0a1b2c3d4e5f6a7b",
    plan: "Project: engineering the looking-glass routing fabric.\nPlan:\n- Wire E2EE tunnels for cross-burrow flood-fill.\n- Follow the white rabbit.\n\"Curiouser and curiouser!\"",
    quicUri: "quic://wonderland.co:4653",
    wsUri: "ws://wonderland.co:4654"
  },
  {
    name: "mad-hatter@tea-party",
    sysop: "Mad Hatter",
    status: "online",
    uptime: "94.2%",
    sparkline: [90.5, 92.1, 95.0, 93.8, 96.2, 92.0, 94.2],
    description: "Dedicated discussions, retro radio broadcasts, and tea-time logistics.",
    listeners: ["quic", "ws", "radio", "telnet"],
    identity: "Ed25519: 2b8a7c9d6e4f3a0c1b9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b",
    plan: "Project: Synching tea pot heat sensors over the Warren Swarm DHT.\nPlan:\n- Calibrate temperature metrics.\n- Re-toss FidoNet mail bundles.\n- Keep it always 6:00 PM.",
    quicUri: "quic://tea-party.net:4653",
    wsUri: "ws://tea-party.net:4654"
  },
  {
    name: "chesire@woods",
    sysop: "Cheshire Cat",
    status: "online",
    uptime: "91.5%",
    sparkline: [100, 95.4, 0, 98.2, 100, 99.1, 91.5],
    description: "Cryptic bulletin boards, ephemeral chat corridors, and ghost services.",
    listeners: ["quic", "ws", "nntp", "finger"],
    identity: "Ed25519: 9f8e7d6c5b4a3c2b1a0f9e8d7c6b5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f",
    plan: "Project: Disappearing routing endpoints (Ephemeral Tunnels).\nPlan:\n- Go invisible when rate limits are exceeded.\n- Leave only a smiling trace on the Finger daemon.\n\"We're all mad here.\"",
    quicUri: "quic://chesire-woods.org:4653",
    wsUri: "ws://chesire-woods.org:4654"
  },
  {
    name: "neo@zion",
    sysop: "Thomas Anderson",
    status: "online",
    uptime: "99.9%",
    sparkline: [99.9, 100, 99.8, 100, 100, 99.9, 100],
    description: "Decentralized file swarms (The Warren), cryptographic key exchanges, and proxy relays.",
    listeners: ["quic", "ws", "tunnels", "finger"],
    identity: "Ed25519: a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2",
    plan: "Project: Bypassing the Agent-scanning firewalls on port 80.\nPlan:\n- Feed the Warren torrent queue with raw source ISO codes.\n- Run load testing harness (warren-stampede).\n- Wake up, Neo.",
    quicUri: "quic://zion-gate.net:4653",
    wsUri: "ws://zion-gate.net:4654"
  },
  {
    name: "red-queen@court",
    sysop: "Iracebeth",
    status: "online",
    uptime: "99.1%",
    sparkline: [98.5, 99.0, 99.5, 99.2, 98.8, 99.4, 99.1],
    description: "Highly moderated, invite-only Burrow. Enforced role ACLs and strict bandwidth caps.",
    listeners: ["quic", "telnet", "finger"],
    identity: "Ed25519: f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3c2b1a0d9e8f7a6b5c4d3e2f1a0b9",
    plan: "Project: Sandboxing guest personas inside Telnet door games.\nPlan:\n- Instantly ban nodes querying unlicensed directories.\n- Crop header icons that aren't painted Red.\n\"Off with their heads!\"",
    quicUri: "quic://queen-court.co:4653",
    wsUri: "ws://queen-court.co:4654"
  },
  {
    name: "white-rabbit@late-run",
    sysop: "Nivens McTwisp",
    status: "online",
    uptime: "93.4%",
    sparkline: [95.0, 89.2, 91.4, 94.0, 96.1, 95.8, 93.4],
    description: "Time synchronization relays, network gossip beacons, and high-frequency ping nodes.",
    listeners: ["quic", "ws", "tunnels"],
    identity: "Ed25519: 0f9e8d7c6b5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c",
    plan: "Project: Compressing anti-entropy gossip packets over UDP.\nPlan:\n- Sync clocks with the Mad Hatter.\n- Run late queue audits.\n\"Oh dear! Oh dear! I shall be too late!\"",
    quicUri: "quic://late-run.net:4653",
    wsUri: "ws://late-run.net:4654"
  },
  {
    name: "keymaker@source",
    sysop: "The Keymaker",
    status: "online",
    uptime: "100%",
    sparkline: [100, 100, 100, 100, 100, 100, 100],
    description: "E2EE double-ratchet key distribution, X3DH handshakes, and sealed sender groups.",
    listeners: ["quic", "tunnels"],
    identity: "Ed25519: 7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b",
    plan: "Project: Generating temporary tunnel keypairs.\nPlan:\n- Open short-lived S2S tunnels.\n- Provide the door, select the key.\n\"One door leads to the source. The others to oblivion.\"",
    quicUri: "quic://keymaker.source:4653",
    wsUri: "ws://keymaker.source:4654"
  },
  {
    name: "trinity@matrix-dock",
    sysop: "Trinity",
    status: "online",
    uptime: "98.7%",
    sparkline: [98.0, 99.1, 98.5, 99.0, 98.8, 98.7, 98.7],
    description: "Secure chat corridors, encrypted newsreaders, and S2S tunnels.",
    listeners: ["quic", "ws", "tunnels", "hotline", "finger"],
    identity: "Ed25519: e7a9c1e2f3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0",
    plan: "Project: High-frequency tunnel key rotation.\nPlan:\n- Re-key all inbound S2S lines every hour.\n- Keep tabs on Zion gates.\n\"I know why you're here, Neo. I know what you've been doing.\"",
    quicUri: "quic://matrix-dock.net:4653",
    wsUri: "ws://matrix-dock.net:4654"
  },
  {
    name: "morpheus@nebuchadnezzar",
    sysop: "Morpheus",
    status: "online",
    uptime: "95.6%",
    sparkline: [93.2, 94.8, 96.1, 95.9, 95.0, 96.5, 95.6],
    description: "Broadcast networks, news feeds, and global operator relays.",
    listeners: ["quic", "ws", "finger", "radio"],
    identity: "Ed25519: f8d9c1b2a3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0",
    plan: "Project: Global broadcasting over Icecast radio.\nPlan:\n- Stream operator instruction records.\n- Locate active personas in wonderland.\n\"Fate, it seems, is not without a sense of irony.\"",
    quicUri: "quic://ship.nebuchadnezzar.net:4653",
    wsUri: "ws://ship.nebuchadnezzar.net:4654"
  },
  {
    name: "march-hare@unbirthday",
    sysop: "March Hare",
    status: "online",
    uptime: "89.9%",
    sparkline: [88.5, 91.2, 90.0, 89.1, 88.0, 90.5, 89.9],
    description: "Chaos channels, unbirthday countdown tables, and BBS legacy door games.",
    listeners: ["quic", "ws", "telnet", "radio"],
    identity: "Ed25519: c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4",
    plan: "Project: Door games optimization.\nPlan:\n- Load cp437 files into cache.\n- Clean up teacup stacks.\n\"Take some more tea!\"",
    quicUri: "quic://march-hare.net:4653",
    wsUri: "ws://march-hare.net:4654"
  },
  {
    name: "dormouse@teapot",
    sysop: "Dormouse",
    status: "offline",
    uptime: "12.4%",
    sparkline: [22.0, 14.5, 8.0, 0, 0, 0, 12.4],
    description: "Low-power swarm storage cache. Sleep-state listener.",
    listeners: ["quic", "ws"],
    identity: "Ed25519: e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d0c1b2a3f4e5d6c7b8a9f0e1d2",
    plan: "Project: Sleeping.\nPlan:\n- Wake up briefly to serve cached Warren manifests.\n- Sleep again.\n\"Twinkle, twinkle, little bat...\"",
    quicUri: "quic://dormouse-sleep.net:4653",
    wsUri: "ws://dormouse-sleep.net:4654"
  }
];

/* ----------------------------------------------------
   Live Directory State
   Starts with the showcase burrows above for instant paint,
   then is replaced by the Looking Glass API feed (/api/burrows
   + /api/events SSE) as soon as it connects.
   ---------------------------------------------------- */
const LIVE_STATE = {
  burrows: BURROWS_DATA,
  glasses: [],             // Looking Glass instances publishing to this directory
  feed: 'connecting',      // connecting | live | reconnecting | showcase
  durable: true,
  serverNow: Date.now(),
  syncedAt: Date.now()
};
let refreshDirectory = () => {};

/* Burrow descriptors arrive from the open announce API — escape anything
   interpolated into innerHTML. */
function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeApiBurrow(b) {
  return {
    ...b,
    identity: b.identity && !String(b.identity).startsWith('Ed25519')
      ? 'Ed25519: ' + b.identity
      : b.identity
  };
}

function relativeGossipTime(burrow) {
  if (!burrow.live || !burrow.lastSeen) return null;
  const drift = Date.now() - LIVE_STATE.syncedAt;
  const secs = Math.max(0, Math.round((LIVE_STATE.serverNow - burrow.lastSeen + drift) / 1000));
  if (secs < 90) return `${secs}s ago`;
  const mins = Math.round(secs / 60);
  if (mins < 90) return `${mins}m ago`;
  return `${Math.round(mins / 60)}h ago`;
}

/* Canonical JSON — must match the directory server & announcer exactly. */
function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

/* Real Ed25519 verification of a live burrow descriptor via WebCrypto.
   Returns true/false, or null when the browser lacks Ed25519 support. */
async function verifyEd25519Descriptor(burrow) {
  try {
    const hexToBytes = hex => new Uint8Array(hex.match(/.{2}/g).map(h => parseInt(h, 16)));
    const key = await crypto.subtle.importKey(
      'raw', hexToBytes(burrow.publicKey), { name: 'Ed25519' }, false, ['verify']
    );
    return await crypto.subtle.verify(
      'Ed25519', key,
      hexToBytes(burrow.signature),
      new TextEncoder().encode(canonicalJson(burrow.descriptor))
    );
  } catch {
    return null;
  }
}

/* Default Wishes Data for the Wishing Well */
const DEFAULT_WISHES = [
  {
    id: "wish-1",
    title: "Add Native E2EE Messaging Threads",
    category: "Protocol",
    desc: "Implement double-ratchet + X3DH keys in native chat rooms and direct messages.",
    votes: 342,
    status: "planned",
    seeding: ["alice@wonderland", "keymaker@source", "neo@zion"]
  },
  {
    id: "wish-2",
    title: "Hotline client v1.9 compatibility patch",
    category: "Legacy",
    desc: "Support for HTXF resume inside late-generation classic Hotline clients.",
    votes: 189,
    status: "progress",
    seeding: ["mad-hatter@tea-party", "trinity@matrix-dock"]
  },
  {
    id: "wish-3",
    title: "ZMODEM file recovery check block",
    category: "BBS",
    desc: "Resume transfers cleanly over dialup speeds when connection cuts during telnet door gameplay.",
    votes: 124,
    status: "fulfilled",
    seeding: ["alice@wonderland", "march-hare@unbirthday"]
  },
  {
    id: "wish-4",
    title: "CP437 character encoder module",
    category: "Core",
    desc: "Clean conversions from CP437/ANSI files to UTF-8 without stripping graphics blocks.",
    votes: 95,
    status: "open",
    seeding: ["chesire@woods"]
  }
];

/* ----------------------------------------------------
   1. Mobile Navigation Menu Toggle
   ---------------------------------------------------- */
function initMobileMenu() {
  const menuToggle = document.getElementById('menu-toggle');
  const mainNav = document.getElementById('main-nav');
  if (!menuToggle || !mainNav) return;

  const isOpen = () => mainNav.classList.contains('active');

  function open() {
    menuToggle.classList.add('active');
    mainNav.classList.add('active');
    menuToggle.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('nav-locked');
    const firstLink = mainNav.querySelector('a');
    if (firstLink) firstLink.focus();
  }

  function close(returnFocus = false) {
    menuToggle.classList.remove('active');
    mainNav.classList.remove('active');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('nav-locked');
    if (returnFocus) menuToggle.focus();
  }

  menuToggle.addEventListener('click', () => {
    if (isOpen()) {
      close();
    } else {
      open();
    }
  });

  // Close menu when clicking a link
  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => close());
  });

  // Escape closes the overlay and returns focus to the toggle
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      close(true);
    }
  });

  // Focus trap: Tab cycles between the toggle button and the overlay links
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !isOpen()) return;
    const cycle = [menuToggle, ...mainNav.querySelectorAll('a')];
    const first = cycle[0];
    const last = cycle[cycle.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  // Never strand an open overlay when resizing up to the desktop layout
  matchMedia('(min-width: 1280px)').addEventListener('change', (e) => {
    if (e.matches) close();
  });
}

/* ----------------------------------------------------
   1b. Header Scroll Compression
   ---------------------------------------------------- */
function initHeaderScroll() {
  const header = document.getElementById('main-header');
  if (!header) return;

  let ticking = false;
  const update = () => {
    header.classList.toggle('scrolled', window.scrollY > 24);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });

  update();
}

/* ----------------------------------------------------
   1c. Scroll Spy — active nav link, sliding indicator,
       and live host-badge path readout
   ---------------------------------------------------- */
function initScrollSpy() {
  const nav = document.getElementById('main-nav');
  const indicator = document.getElementById('nav-indicator');
  const badgePath = document.getElementById('host-badge-path');
  if (!nav) return;

  // Section id -> host-badge pseudo-path shown while that section is active
  const SECTION_PATHS = {
    'about': '~/vision',
    'ecosystem': '~/ecosystem',
    'directory': '~/looking-glass',
    'legacy': '~/legacy-doors',
    'wishing-well': '~/wishing-well',
    'get-started': '~/get-started',
    'console': '~/console'
  };

  const sections = Object.keys(SECTION_PATHS)
    .map(id => document.getElementById(id))
    .filter(Boolean)
    .sort((a, b) => a.offsetTop - b.offsetTop);
  if (!sections.length) return;

  const headerH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 68;
  // Anchor clicks land sections at scroll-padding-top (header + 1rem), so the
  // spy threshold must sit at or below that landing line or the clicked
  // section never becomes active.
  const spyOffset = headerH + 24;
  let activeId = null;

  const activeLink = () => activeId ? nav.querySelector(`a[href="#${activeId}"]`) : null;

  function positionIndicator(link) {
    if (!indicator) return;
    if (!link) {
      indicator.style.width = '0px';
      return;
    }
    // offsetLeft/offsetWidth are measured against the positioned nav ul
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.transform = `translateX(${link.offsetLeft}px)`;
  }

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    nav.querySelectorAll('a').forEach(a => a.classList.remove('nav-active'));
    const link = activeLink();
    if (link) link.classList.add('nav-active');
    positionIndicator(link);
    if (badgePath) badgePath.textContent = ':' + (id ? SECTION_PATHS[id] : '~/');
  }

  // The last section whose top has scrolled past the header wins; above the
  // hero no section is active and the badge path resets to :~/
  function refresh() {
    let current = null;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= spyOffset) {
        current = section.id;
      }
    }
    setActive(current);
  }

  const observer = new IntersectionObserver(refresh, {
    rootMargin: `-${spyOffset}px 0px -55% 0px`,
    threshold: 0
  });
  sections.forEach(section => observer.observe(section));

  // Keep the indicator glued to the active link across layout shifts
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => positionIndicator(activeLink()), 100);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => positionIndicator(activeLink()));
  }

  refresh();
}

/* ----------------------------------------------------
   2. Matrix Rain Background Effect (Alice + Cyberspace)
   ---------------------------------------------------- */
function initMatrixRain() {
  const canvas = document.getElementById('matrix-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  // Characters mix (Matrix code + Alice symbols)
  const charString = "010101ABCDEFGHIJKLMNOPQRSTUVWXYZ♣♦♥♠★☉☿♀♁♂♃♄♅♆♇🪞🐇🕰️🗝️☕🃏";
  const chars = charString.split('');

  const fontSize = 14;
  let columns = 0;
  let drops = [];

  // Set canvas size AND recompute rain columns together (single resize path)
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    columns = Math.floor(canvas.width / fontSize);
    drops = Array(columns).fill(1);
  }
  resizeCanvas();

  // Merged, debounced resize handler (was two separate listeners)
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeCanvas();
      // Static-frame mode never loops, so repaint its single frame post-resize
      if (REDUCED_MOTION.matches) draw();
    }, 150);
  });

  // Color mode (matrix green or wonderland purple/cyan)
  let rainTheme = 'cyan-purple'; // Default cyber-mystical

  // Function to draw rain
  function draw() {
    // Check if current theme is light (explicitly or via system preferences)
    const isLightTheme = document.documentElement.getAttribute('data-theme') === 'light' || 
                         (document.documentElement.getAttribute('data-theme') === 'system' && 
                          window.matchMedia('(prefers-color-scheme: light)').matches);

    // Semi-transparent block to create trailing fade effect
    ctx.fillStyle = isLightTheme ? 'rgba(245, 247, 250, 0.08)' : 'rgba(10, 14, 23, 0.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < drops.length; i++) {
      const text = chars[Math.floor(Math.random() * chars.length)];
      
      if (isLightTheme) {
        if (rainTheme === 'green') {
          ctx.fillStyle = '#059669';
        } else if (rainTheme === 'purple') {
          ctx.fillStyle = '#7c3aed';
        } else {
          const ratio = drops[i] * fontSize / canvas.height;
          if (ratio < 0.3) {
            ctx.fillStyle = '#0284c7';
          } else if (ratio < 0.7) {
            ctx.fillStyle = '#7c3aed';
          } else {
            ctx.fillStyle = '#db2777';
          }
        }
      } else {
        if (rainTheme === 'green') {
          ctx.fillStyle = '#00ff66';
        } else if (rainTheme === 'purple') {
          ctx.fillStyle = '#d946ef';
        } else {
          const ratio = drops[i] * fontSize / canvas.height;
          if (ratio < 0.3) {
            ctx.fillStyle = '#38bdf8';
          } else if (ratio < 0.7) {
            ctx.fillStyle = '#a855f7';
          } else {
            ctx.fillStyle = '#d946ef';
          }
        }
      }

      ctx.font = fontSize + 'px monospace';
      
      const x = i * fontSize;
      const y = drops[i] * fontSize;
      ctx.fillText(text, x, y);

      if (y > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  // requestAnimationFrame loop throttled to ~30fps (replaces setInterval)
  let rafId = null;
  let running = false;
  let last = 0;

  function loop(ts) {
    if (running) rafId = requestAnimationFrame(loop);
    if (ts - last < 33) return;
    last = ts;
    draw();
  }

  function startLoop() {
    if (running) return;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  // Rain opacity for the active rain theme (mirrors setMatrixTheme's values)
  function themeOpacity() {
    if (rainTheme === 'green') return '0.35';
    if (rainTheme === 'purple') return '0.25';
    return '0.15';
  }

  // Reduced motion: no loop — exactly one static frame at whisper opacity
  function applyMotionPreference() {
    if (REDUCED_MOTION.matches) {
      stopLoop();
      draw();
      canvas.style.opacity = '0.06';
    } else {
      canvas.style.opacity = themeOpacity();
      if (!document.hidden) startLoop();
    }
  }
  REDUCED_MOTION.addEventListener('change', applyMotionPreference);

  // Pause the rain entirely while the tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else if (!REDUCED_MOTION.matches) {
      startLoop();
    }
  });

  applyMotionPreference();

  window.setMatrixTheme = function(themeName) {
    rainTheme = themeName;
    const canvasEl = document.getElementById('matrix-canvas');
    if (themeName === 'green') {
      canvasEl.style.opacity = '0.35';
    } else if (themeName === 'purple') {
      canvasEl.style.opacity = '0.25';
    } else {
      canvasEl.style.opacity = '0.15';
    }
  };
}

/* ----------------------------------------------------
   3. Portal Interactive Mechanism
   ---------------------------------------------------- */
function initPortal() {
  const portal = document.getElementById('portal-mirror-interactive');
  if (!portal) return;

  portal.addEventListener('click', () => {
    portal.classList.toggle('shattered');
    
    if (portal.classList.contains('shattered')) {
      document.body.classList.add('portal-activated');
      window.setMatrixTheme('green');
      
      printTerminalDirectLine("\n[SYSTEM] Portal shattered. Down the Rabbit Hole. Code rain set to Matrix Green Pill mode.");
      printTerminalDirectLine("[SYSTEM] Type 'connect' to access wonderland or explore the command list using 'help'.");
      
      setTimeout(() => {
        document.getElementById('about').scrollIntoView({ behavior: 'smooth' });
      }, 800);
    } else {
      document.body.classList.remove('portal-activated');
      window.setMatrixTheme('cyan-purple');
      printTerminalDirectLine("\n[SYSTEM] Portal restored. Resetting optics to standard RabbitHole view.");
    }
  });
}

/* ----------------------------------------------------
   4. Tab Switcher Logic (Legacy Doors)
   ---------------------------------------------------- */
function initLegacyTabs() {
  const tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
  const tabPanels = document.querySelectorAll('.tab-panel');

  function activateTab(btn) {
    tabBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
      b.setAttribute('tabindex', '-1'); // roving tabindex
    });
    tabPanels.forEach(p => p.classList.remove('active'));

    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    btn.setAttribute('tabindex', '0');
    const panelId = btn.getAttribute('aria-controls');
    const targetPanel = document.getElementById(panelId);
    if (targetPanel) targetPanel.classList.add('active');
  }

  tabBtns.forEach(btn => {
    btn.setAttribute('tabindex', btn.classList.contains('active') ? '0' : '-1');
    btn.addEventListener('click', () => activateTab(btn));

    // Arrow-key navigation between tabs (selection follows focus)
    btn.addEventListener('keydown', (e) => {
      let idx = tabBtns.indexOf(btn);
      if (e.key === 'ArrowLeft') idx = (idx - 1 + tabBtns.length) % tabBtns.length;
      else if (e.key === 'ArrowRight') idx = (idx + 1) % tabBtns.length;
      else if (e.key === 'Home') idx = 0;
      else if (e.key === 'End') idx = tabBtns.length - 1;
      else return;
      e.preventDefault();
      tabBtns[idx].focus();
      activateTab(tabBtns[idx]);
    });
  });
}

/* ----------------------------------------------------
   5. Looking Glass Directory Logic
   ---------------------------------------------------- */
function initLookingGlass() {
  const listContainer = document.getElementById('burrows-directory-list');
  const searchInput = document.getElementById('directory-search');
  const filterBtns = document.querySelectorAll('#directory .filter-btn');
  
  // Modal Elements
  const modal = document.getElementById('descriptor-modal');
  const modalClose = document.getElementById('modal-close-btn');
  const tabInfo = document.getElementById('btn-tab-info');
  const tabJson = document.getElementById('btn-tab-json');
  const panelInfo = document.getElementById('modal-panel-info');
  const panelJson = document.getElementById('modal-panel-json');
  const verifyBtn = document.getElementById('modal-verify-btn');
  const connectBtn = document.getElementById('modal-connect-btn');
  
  if (!listContainer) return;

  let currentFilter = 'all';
  let searchQuery = '';
  // Fingerprints of the last render, used to flash rows that changed
  // when a realtime gossip update arrives.
  let lastRowPrints = new Map();

  // Render initial list
  renderDirectory();

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase();
      renderDirectory();
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-category');
      renderDirectory();
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }

  // Native close paths (Escape, closedby="any" light dismiss) bypass
  // closeModal(), so restore body scroll + fallback class on the event —
  // otherwise the page stays frozen behind an already-closed dialog
  if (modal) {
    modal.addEventListener('close', () => {
      document.body.style.overflow = '';
      modal.classList.remove('active');
    });
  }
  
  // Close modal clicking outside content (fallback for browsers without closedby="any" support)
  if (!('closedBy' in HTMLDialogElement.prototype) && modal) {
    modal.addEventListener('click', (event) => {
      if (event.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if (isDialogContent) return;
      closeModal();
    });
  }

  if (tabInfo && tabJson && panelInfo && panelJson) {
    tabInfo.addEventListener('click', () => {
      tabInfo.classList.add('active');
      tabInfo.setAttribute('aria-selected', 'true');
      tabJson.classList.remove('active');
      tabJson.setAttribute('aria-selected', 'false');
      panelInfo.classList.add('active');
      panelJson.classList.remove('active');
    });

    tabJson.addEventListener('click', () => {
      tabJson.classList.add('active');
      tabJson.setAttribute('aria-selected', 'true');
      tabInfo.classList.remove('active');
      tabInfo.setAttribute('aria-selected', 'false');
      panelJson.classList.add('active');
      panelInfo.classList.remove('active');
    });
  }

  function renderDirectory() {
    listContainer.innerHTML = '';

    const filtered = LIVE_STATE.burrows.filter(burrow => {
      const matchesSearch = 
        burrow.name.toLowerCase().includes(searchQuery) ||
        burrow.sysop.toLowerCase().includes(searchQuery) ||
        burrow.description.toLowerCase().includes(searchQuery) ||
        burrow.identity.toLowerCase().includes(searchQuery) ||
        burrow.quicUri.toLowerCase().includes(searchQuery) ||
        burrow.wsUri.toLowerCase().includes(searchQuery);

      if (!matchesSearch) return false;

      if (currentFilter === 'all') return true;
      if (currentFilter === 'chat') return burrow.listeners.includes('quic') || burrow.listeners.includes('ws');
      // showcase: neo@zion always surfaces under Warren Swarms for the demo narrative
      if (currentFilter === 'files') return burrow.listeners.includes('tunnels') || burrow.name === 'neo@zion';
      if (currentFilter === 'radio') return burrow.listeners.includes('radio');
      if (currentFilter === 'bbs') return burrow.listeners.includes('telnet');
      if (currentFilter === 'hotline') return burrow.listeners.includes('hotline');

      return true;
    });

    const activeCounter = document.getElementById('directory-stat-burrows');
    if (activeCounter) {
      activeCounter.textContent = filtered.filter(b => b.status === 'online').length;
    }
    // Hero strip reflects the whole network, not the directory's filter/search
    const heroCounter = document.getElementById('stat-burrows-counter');
    if (heroCounter) {
      heroCounter.textContent = LIVE_STATE.burrows.filter(b => b.status === 'online').length;
    }

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="glassmorphic directory-empty-state" role="status">
          ⚠️ NO ACTIVE BURROWS FOUND GOSSIPING IN COORD CELL
          <span class="directory-empty-hint">Try a different search term or switch back to All Burrows.</span>
        </div>
      `;
      return;
    }

    const nextRowPrints = new Map();

    filtered.forEach(burrow => {
      const row = document.createElement('div');
      row.className = 'burrow-row glassmorphic hover-glow-' + (burrow.status === 'online' ? 'green' : 'purple');

      const sparkPath = generateSparklinePath(burrow.sparkline);
      const sparkColor = burrow.status === 'online' ? 'var(--accent-green)' : 'oklch(50% 0.1 20)';

      let serviceBadges = '';
      burrow.listeners.forEach(lis => {
        const isCore = ["quic", "ws", "tunnels"].includes(lis);
        serviceBadges += `<span class="srv-badge ${isCore ? 'active-srv' : ''}">${esc(String(lis).toUpperCase())}</span>`;
      });

      const livePill = burrow.live ? '<span class="live-pill code-font">LIVE</span>' : '';
      const gossipTime = relativeGossipTime(burrow);
      const gossipLabel = gossipTime
        ? `<span class="burrow-lastseen code-font" data-name="${esc(burrow.name)}">📡 last report ${gossipTime}</span>`
        : '';

      row.innerHTML = `
        <div class="burrow-indicator-wrapper">
          <span class="burrow-indicator ${burrow.status === 'online' ? 'online' : 'offline'}" role="img" aria-label="${burrow.status === 'online' ? 'Online' : 'Offline'}" title="${burrow.status === 'online' ? 'Online' : 'Offline'}"></span>
        </div>
        <div class="burrow-info-col">
          <span class="burrow-name">${esc(burrow.name)} ${livePill} <span class="burrow-sysop">by ${esc(burrow.sysop)}</span></span>
          <span class="burrow-desc">${esc(burrow.description)}</span>
        </div>
        <div class="badges-container">
          ${serviceBadges}
        </div>
        <div class="sparkline-container">
          <span class="sparkline-label">7D UPTIME: ${esc(burrow.uptime)}</span>
          <svg class="sparkline-svg" viewBox="0 0 100 20" aria-hidden="true" focusable="false">
            <path d="${sparkPath}" stroke="${sparkColor}" fill="none" stroke-width="1.5"></path>
          </svg>
          ${gossipLabel}
        </div>
        <div>
          <button class="btn btn-secondary inspect-btn" data-name="${esc(burrow.name)}" aria-label="Inspect ${esc(burrow.name)}">Inspect</button>
        </div>
      `;

      // New rows (absent from the previous render) get the self-drawing
      // sparkline; unchanged rows keep their stroke fully drawn (no churn)
      if (!lastRowPrints.has(burrow.name)) {
        row.classList.add('row-new');
      }

      // Flash rows whose descriptor state changed since the previous render.
      // Match on animationName: the sparkline draw also bubbles animationend
      // up to the row and must not consume the flash-removal handler.
      const print = JSON.stringify([burrow.status, burrow.lastSeen, burrow.description, burrow.listeners, burrow.uptime]);
      nextRowPrints.set(burrow.name, print);
      if (lastRowPrints.size && lastRowPrints.get(burrow.name) !== print) {
        row.classList.add('row-updated');
        row.addEventListener('animationend', function onFlashEnd(e) {
          if (e.animationName !== 'row-gossip-flash') return;
          row.classList.remove('row-updated');
          row.removeEventListener('animationend', onFlashEnd);
        });
      }

      row.addEventListener('click', (e) => {
        if (!e.target.classList.contains('inspect-btn')) {
          openDescriptorModal(burrow);
        }
      });

      row.querySelector('.inspect-btn').addEventListener('click', () => {
        openDescriptorModal(burrow);
      });

      listContainer.appendChild(row);
    });

    lastRowPrints = nextRowPrints;
  }

  // Let the live feed re-render on gossip updates
  refreshDirectory = renderDirectory;

  function generateSparklinePath(data) {
    const xStep = 100 / 6;
    let points = [];
    for (let i = 0; i < data.length; i++) {
      const x = i * xStep;
      const y = 18 - (data[i] / 100) * 16;
      points.push(`${x},${y}`);
    }
    return `M ${points.join(' L ')}`;
  }

  function openDescriptorModal(burrow) {
    if (!modal) return;

    verifyBtn.className = 'btn btn-secondary';
    verifyBtn.textContent = 'Verify Signature';
    verifyBtn.disabled = false;

    document.getElementById('modal-burrow-name').textContent = burrow.name;
    document.getElementById('info-id-key').textContent = burrow.identity;
    document.getElementById('info-quic-uri').textContent = burrow.quicUri;
    document.getElementById('info-ws-uri').textContent = burrow.wsUri;
    document.getElementById('info-plan-text').textContent = burrow.plan;

    const badgesBox = document.getElementById('info-listeners-badges');
    badgesBox.innerHTML = '';
    burrow.listeners.forEach(lis => {
      const badge = document.createElement('span');
      badge.className = 'srv-badge active-srv';
      badge.textContent = lis.toUpperCase();
      badgesBox.appendChild(badge);
    });

    // Which Looking Glass instances reported this burrow
    const sourcesBox = document.getElementById('info-sources-badges');
    if (sourcesBox) {
      sourcesBox.innerHTML = '';
      if (burrow.live && burrow.sources?.length) {
        burrow.sources.forEach(src => {
          const badge = document.createElement('span');
          badge.className = 'srv-badge glass-badge ' + (src.official ? 'glass-official' : 'glass-community');
          badge.textContent = `${src.glass} · ${src.official ? 'OFFICIAL' : 'COMMUNITY'}`;
          sourcesBox.appendChild(badge);
        });
      } else {
        const badge = document.createElement('span');
        badge.className = 'srv-badge';
        badge.textContent = 'SHOWCASE SEED — not yet reported by a Looking Glass';
        sourcesBox.appendChild(badge);
      }
    }

    // Live burrows expose the exact signed envelope they announced with;
    // seed burrows show a representative mock descriptor.
    const rawJsonPayload = burrow.live && burrow.descriptor
      ? {
          descriptor: burrow.descriptor,
          publicKey: burrow.publicKey,
          signature: burrow.signature,
          directory_observations: {
            first_seen: burrow.firstSeen,
            last_report: burrow.lastSeen,
            report_count: burrow.reportCount,
            status: burrow.status,
            reported_by: (burrow.sources || []).map(s => ({
              glass: s.glass,
              official: s.official,
              status: s.status,
              at: s.t
            }))
          }
        }
      : {
          descriptor: {
            name: burrow.name,
            timestamp: Date.now(),
            identity_key: burrow.identity.replace("Ed25519: ", ""),
            endpoints: {
              quic: burrow.quicUri,
              websocket: burrow.wsUri
            },
            services: burrow.listeners,
            sysop: burrow.sysop,
            uptime_ratio_7d: parseFloat(burrow.uptime),
            verifiable_signature: "blake3-ed25519-sig: " + Math.random().toString(16).substring(2, 10) + "..."
          },
          seed_entry: true
        };
    document.getElementById('descriptor-json-raw').textContent = JSON.stringify(rawJsonPayload, null, 2);

    verifyBtn.onclick = async () => {
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying Ed25519 Signature...';

      const modalContent = modal.querySelector('.modal-content');
      modalContent.classList.add('verify-flash');

      // Live descriptors get REAL WebCrypto Ed25519 verification of the
      // announced envelope; seeds keep the scripted showcase animation.
      const isReal = burrow.live && burrow.descriptor && burrow.signature;
      const result = isReal ? await verifyEd25519Descriptor(burrow) : true;

      setTimeout(() => {
        modalContent.classList.remove('verify-flash');
        if (result === true) {
          verifyBtn.textContent = isReal ? '✓ Signature Valid (WebCrypto)' : '✓ Signature Valid';
          verifyBtn.className = 'btn btn-secondary text-glow-green';
          printTerminalDirectLine(`\n[Looking Glass] Verified descriptor for '${esc(burrow.name)}'. Cryptographic signature: VALID${isReal ? ' (Ed25519 via WebCrypto)' : ''}.`);
        } else if (result === false) {
          verifyBtn.textContent = '✗ SIGNATURE INVALID';
          verifyBtn.className = 'btn btn-secondary text-glow-red';
          printTerminalDirectLine(`\n[Looking Glass] ⚠ Descriptor for '${esc(burrow.name)}' FAILED Ed25519 verification!`, 'text-glow-red');
        } else {
          verifyBtn.textContent = '⚠ Ed25519 unsupported in this browser';
          verifyBtn.className = 'btn btn-secondary';
          verifyBtn.disabled = false;
        }
      }, 700);
    };

    connectBtn.onclick = () => {
      closeModal();
      if (window.terminalConnectTo && burrow.status === 'online') {
        window.terminalConnectTo(burrow.name, burrow.wsUri);
      } else if (burrow.status !== 'online') {
        printTerminalDirectLine(`\n❌ Error: Cannot connect to '${esc(burrow.name)}'. Host is offline.`, 'text-glow');
        document.getElementById('console').scrollIntoView({ behavior: 'smooth' });
      }
    };

    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('aria-hidden', 'false');
    }
    // Belt and braces: .active is harmless beside the native [open] attribute
    // and keeps the fallback overlay styling in sync in both paths
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    if (typeof modal.close === 'function') {
      modal.close();
    } else {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }
}

/* ----------------------------------------------------
   5b. Looking Glass Live Feed (API + SSE realtime)
   ---------------------------------------------------- */
function initDirectoryFeed() {
  const pill = document.getElementById('feed-status');
  const pillText = document.getElementById('feed-status-text');
  let lastLogT = 0;
  let firstSnapshot = true;
  let stream = null;

  const FEED_LABELS = {
    connecting: 'CONNECTING…',
    live: 'LIVE GOSSIP FEED',
    reconnecting: 'RECONNECTING…',
    showcase: 'SHOWCASE MODE'
  };

  function setFeedStatus(mode) {
    LIVE_STATE.feed = mode;
    if (!pill || !pillText) return;
    pill.className = `feed-status code-font feed-${mode}`;
    pillText.textContent = FEED_LABELS[mode] + (mode === 'live' && !LIVE_STATE.durable ? ' · EPHEMERAL STORE' : '');
  }

  function applySnapshot(snap) {
    LIVE_STATE.burrows = (snap.burrows || []).map(normalizeApiBurrow);
    LIVE_STATE.glasses = snap.glasses || [];
    LIVE_STATE.serverNow = snap.now || Date.now();
    LIVE_STATE.syncedAt = Date.now();
    LIVE_STATE.durable = snap.durable !== false;
    refreshDirectory();

    // Live Looking Glass counters (hero panel + directory panel)
    const freshGlasses = LIVE_STATE.glasses.filter(g => g.fresh).length;
    const total = LIVE_STATE.glasses.length;
    const heroGlassStat = document.getElementById('stat-glasses');
    if (heroGlassStat) heroGlassStat.textContent = `${total} ${total === 1 ? 'Index' : 'Indexes'}`;
    const dirGlassStat = document.getElementById('directory-stat-glasses');
    if (dirGlassStat) dirGlassStat.textContent = total === 0 ? 'Awaiting' : `${freshGlasses}/${total} Fresh`;

    // Surface fresh gossip events in the terminal (skip backlog on first load)
    const log = snap.log || [];
    const fresh = log.filter(e => e.t > lastLogT).reverse();
    if (!firstSnapshot) {
      fresh.slice(-6).forEach(e => {
        const tone = e.type === 'retire' ? 'text-muted'
          : e.type === 'join' ? 'text-glow-green'
          : 'text-glow-green';
        printTerminalDirectLine(`\n[Looking Glass] ${esc(e.msg)}`, tone);
      });
    }
    if (log.length) lastLogT = Math.max(lastLogT, ...log.map(e => e.t));
    firstSnapshot = false;
  }

  function openStream() {
    if (stream) stream.close();
    stream = new EventSource('/api/events');
    stream.addEventListener('directory', ev => {
      setFeedStatus('live');
      try { applySnapshot(JSON.parse(ev.data)); } catch { /* malformed frame — wait for next */ }
    });
    stream.onopen = () => setFeedStatus('live');
    stream.onerror = () => {
      // EventSource retries automatically (server sends retry: 3000)
      if (LIVE_STATE.feed !== 'showcase') setFeedStatus('reconnecting');
    };
  }

  async function bootstrap() {
    setFeedStatus('connecting');
    try {
      const resp = await fetch('/api/burrows', { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      applySnapshot(await resp.json());
      setFeedStatus('live');
      openStream();
    } catch {
      // No API available (static dev server / offline) — keep showcase data
      setFeedStatus('showcase');
      firstSnapshot = false;
    }
  }

  // Tick the per-row "last report" labels without re-rendering rows
  setInterval(() => {
    document.querySelectorAll('.burrow-lastseen').forEach(el => {
      const burrow = LIVE_STATE.burrows.find(b => b.name === el.getAttribute('data-name'));
      const t = burrow && relativeGossipTime(burrow);
      if (t) el.textContent = `📡 last report ${t}`;
    });
  }, 5000);

  bootstrap();
}

/* ----------------------------------------------------
   6. Wishing Well Logic
   ---------------------------------------------------- */
function initWishingWell() {
  const listContainer = document.getElementById('wishes-list');
  const form = document.getElementById('new-wish-form');
  if (!listContainer) return;

  // Load from localStorage or use defaults
  let wishes = null;
  try { wishes = JSON.parse(safeStorage.get('rh-wishes')); } catch (e) { wishes = null; }
  if (!Array.isArray(wishes) || wishes.length === 0) {
    wishes = [...DEFAULT_WISHES];
  }

  function saveWishes() {
    safeStorage.set('rh-wishes', JSON.stringify(wishes));
  }

  function renderWishes() {
    listContainer.innerHTML = '';
    // Sort wishes by votes descending
    const sorted = [...wishes].sort((a, b) => b.votes - a.votes);

    sorted.forEach(wish => {
      const item = document.createElement('div');
      item.className = 'wish-item';
      
      item.innerHTML = `
        <div class="wish-votes">
          <button class="wish-vote-btn" data-id="${esc(wish.id)}" aria-label="Upvote request">▲</button>
          <span class="wish-votes-count">${esc(wish.votes)}</span>
        </div>
        <div class="wish-details">
          <h4 class="wish-title">${esc(wish.title)}</h4>
          <p class="wish-blurb">${esc(wish.desc)}</p>
          <div class="wish-meta">
            <span class="srv-badge active-srv wish-cat-badge">${esc(String(wish.category ?? '').toUpperCase())}</span>
            <span class="wish-status-badge ${esc(wish.status)}">${esc(String(wish.status ?? '').toUpperCase())}</span>
            <span class="wish-seeding">📡 Seeding: ${esc((wish.seeding || []).join(', '))}</span>
          </div>
        </div>
      `;

      item.querySelector('.wish-vote-btn').addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const found = wishes.find(w => w.id === id);
        if (found) {
          found.votes++;
          saveWishes();
          renderWishes();

          // Keep keyboard focus on the same wish's vote button across the re-render
          const restored = listContainer.querySelector(`.wish-vote-btn[data-id="${CSS.escape(id)}"]`);
          if (restored) restored.focus();

          if (window.printTerminalDirectLine) {
            window.printTerminalDirectLine(`\n[Wishing Well] Cast consensus vote for request '${esc(found.title)}' (+1). Current tally: ${esc(found.votes)}`);
          }
        }
      });

      listContainer.appendChild(item);
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('wish-title');
      const catInput = document.getElementById('wish-category');
      const descInput = document.getElementById('wish-desc');

      if (!titleInput || !catInput || !descInput) return;

      const newWish = {
        id: 'wish-' + Date.now(),
        title: titleInput.value.trim(),
        category: catInput.value,
        desc: descInput.value.trim(),
        votes: 1, // Self-upvote
        status: "open",
        seeding: ["guest@rabbithole"]
      };

      wishes.push(newWish);
      saveWishes();
      renderWishes();

      if (window.printTerminalDirectLine) {
        window.printTerminalDirectLine(`\n[Wishing Well] Broadcasted new request descriptor: '${esc(newWish.title)}'. Syncing to gossip pool...`);
      }

      titleInput.value = '';
      descInput.value = '';
    });
  }

  renderWishes();
}

/* ----------------------------------------------------
   7. Interactive Audio Player (Radio)
   ---------------------------------------------------- */
function initRadioPlayer() {
  const playBtn = document.querySelector('.radio-mock-player .play-btn');
  const visualizer = document.querySelector('.radio-mock-player .radio-visualizer');
  if (!playBtn || !visualizer) return;

  // Set default playing state
  visualizer.classList.add('playing');

  playBtn.addEventListener('click', () => {
    const isPlaying = visualizer.classList.contains('playing');
    if (isPlaying) {
      visualizer.classList.remove('playing');
      playBtn.textContent = '▶';
      if (window.printTerminalDirectLine) {
        window.printTerminalDirectLine('\n[Radio] Stopped ICY audio stream decode.', 'text-muted');
      }
    } else {
      visualizer.classList.add('playing');
      playBtn.textContent = '⏸';
      if (window.printTerminalDirectLine) {
        window.printTerminalDirectLine('\n[Radio] Resumed streaming ICY DJ source feed (128kbps stereo).', 'text-glow-green');
      }
    }
  });
}

/* ----------------------------------------------------
   8. Interactive Virtual CLI (Terminal)
   ---------------------------------------------------- */
let printTerminalDirectLine = () => {};

function initTerminal() {
  const terminal = document.getElementById('main-terminal');
  const output = document.getElementById('terminal-output-log');
  const input = document.getElementById('terminal-input-field');
  const latency = document.getElementById('terminal-latency');
  const promptIndicator = document.getElementById('term-prompt-indicator');
  if (!terminal || !output || !input) return;

  let terminalState = 'normal';
  let currentUser = '';
  let activeBurrow = 'wonderland';

  setInterval(() => {
    const lat = Math.floor(Math.random() * 15) + 18;
    if (latency) latency.textContent = `PING: ${lat}ms`;
  }, 3000);

  terminal.addEventListener('click', () => {
    input.focus();
  });

  printTerminalDirectLine = function(text, cssClass = 'text-glow-green') {
    const line = document.createElement('div');
    line.className = `terminal-line ${cssClass}`;
    line.innerHTML = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  };

  window.terminalConnectTo = function(burrowName, wsUri) {
    document.getElementById('console').scrollIntoView({ behavior: 'smooth' });
    
    const divider = document.createElement('div');
    divider.className = 'terminal-line text-muted';
    divider.innerHTML = '------------------------------------------------';
    output.appendChild(divider);

    terminalState = 'auth_user';
    activeBurrow = burrowName;
    promptIndicator.textContent = `[username]:`;
    input.type = 'text';
    input.value = '';

    const connLine = document.createElement('div');
    connLine.className = 'terminal-line';
    connLine.innerHTML = `Connecting to ${esc(wsUri)} ... <span class="text-glow-green">CONNECTED</span>\nArgon2id KDF parameters loaded.\nEnter username (try 'alice'):`;
    output.appendChild(connLine);
    output.scrollTop = output.scrollHeight;
    
    setTimeout(() => {
      input.focus();
    }, 500);
  };

  const commands = {
    help: () => {
      return `Available commands:
  <span class="text-white">help</span>            - Display this directory of commands.
  <span class="text-white">glass</span>           - Query the LIVE directory index & Looking Glasses.
  <span class="text-white">publish</span>         - How Looking Glasses publish to this directory.
  <span class="text-white">status</span>          - Check state of local Burrow server.
  <span class="text-white">tunnels</span>         - List federated secure S2S Tunnel connections.
  <span class="text-white">warren</span>          - Search the swarm DHT catalogue (rabbit:// links).
  <span class="text-white">stampede</span>        - Run Warren Stampede load simulation benchmark.
  <span class="text-white">connect</span>         - Connect & sign in to a remote Burrow.
  <span class="text-white">download</span>        - Show download links for client and server.
  <span class="text-white">matrix</span>          - Toggle Matrix green rain background.
  <span class="text-white">mirrors</span>         - Toggle Cyber-Mystical cyan-purple rain.
  <span class="text-white">rabbit</span>          - Show a secret from Wonderland.
  <span class="text-white">clear</span>           - Clear console window buffer.`;
    },
    glass: () => {
      const feedLabel = LIVE_STATE.feed === 'live'
        ? '<span class="text-glow-green">LIVE</span>'
        : `<span class="text-purple">${LIVE_STATE.feed.toUpperCase()}</span>`;
      const glassRows = LIVE_STATE.glasses.length
        ? LIVE_STATE.glasses.map(g => {
            const tag = g.official ? '<span class="text-glow-green">[OFFICIAL]</span>' : '<span class="text-purple">[COMMUNITY]</span>';
            const state = g.fresh ? '<span class="text-glow-green">FRESH</span>' : '<span class="text-muted">STALE</span>';
            return `  ◆ <span class="text-white">${esc(g.name)}</span> ${tag} ${state} · ${esc(g.burrowsReported)} burrows reported`;
          }).join('\n')
        : '  <span class="text-muted">(no Looking Glass has published yet — showing showcase seeds)</span>';
      const rows = LIVE_STATE.burrows.map(b => {
        const dot = b.status === 'online' ? '<span class="text-glow-green">●</span>' : '<span class="text-muted">●</span>';
        const liveTag = b.live ? ' <span class="text-glow-green">[LIVE]</span>' : ' <span class="text-muted">[SEED]</span>';
        const gossip = relativeGossipTime(b);
        return `  ${dot} <span class="text-white">${esc(b.name)}</span>${liveTag} ${esc(String(b.status).toUpperCase())} · uptime ${esc(b.uptime)}${gossip ? ' · reported ' + gossip : ''}`;
      }).join('\n');
      const online = LIVE_STATE.burrows.filter(b => b.status === 'online').length;
      return `[Directory Index — feed: ${feedLabel}]\n\nLooking Glasses publishing here:\n${glassRows}\n\nBurrows:\n${rows}\n\n  ${online}/${LIVE_STATE.burrows.length} burrows online. Realtime SSE stream: /api/events`;
    },
    publish: () => {
      return `[Looking Glass → Directory Publishing]
  Burrows do NOT announce here. They announce to the official Looking Glass
  coordinator at <span class="text-white">tracker.rabbit.direct:4650</span> (set via gossip_coordinators).

  Looking Glass indexes — official and community-run — publish their verified
  views to this directory over HTTPS:

  <span class="text-glow-green">$ node scripts/glass-publish.mjs --name glass.your-domain.net \\
      --operator "You" --burrows ./verified-index.json \\
      --directory ${location.origin}</span>

  - A persistent glass keypair is generated at ~/.config/rabbithole/glass-keys/
  - Publishes carry each burrow's own signed descriptor (verified twice)
  - Publish every 60s; a glass silent for ~180s has its reports marked stale
  - Endpoint: <span class="text-white">POST /api/publish</span> · Docs in the README`;
    },
    status: () => {
      return `[Burrow Status]
  Server Name:    <span class="text-white">flagship-burrow</span>
  Network Domain: <span class="text-white">wonderland.co</span>
  Version:        <span class="text-white">0.61.0-alpha (Wave 14)</span>
  Identity Key:   <span class="text-white">Ed25519: 7d6cf4a1...f4a1 (Argon2id KDF verification)</span>
  Uptime:         <span class="text-white">164h 23m 12s</span>
  
  Listeners (Active):
    - QUIC transport on port <span class="text-glow-green">4653</span> (Rate Limit: 200 req/s)
    - WebSockets fallback on port <span class="text-glow-green">4654</span>
    - Embedded PWA web server on port <span class="text-glow-green">8080</span>
    - Legacy Telnet BBS server on port <span class="text-glow-green">2323</span>
    - Legacy Hotline host on ports <span class="text-glow-green">5500/5501</span>
    - Legacy Finger server on port <span class="text-glow-green">7979</span>
    - Legacy Icecast Audio source on ports <span class="text-glow-green">8000/8001</span>`;
    },
    tunnels: () => {
      return `[Tunnel Mesh Network]
  Active peer S2S connections: 3
    <span class="text-white">mad-hatter.tunnel.net</span> -> Connected (QUIC, Latency: 12ms, Delta sync: OK)
    <span class="text-white">chesire-cat.tunnel.net</span> -> Connected (QUIC, Latency: 44ms, Delta sync: Idle)
    <span class="text-white">zion-gate.tunnel.net</span>   -> Connected (QUIC, Latency: 85ms, Delta sync: Swarming)
  
  Federation protocol: RHP-S2S (RFC-0046 Tunnels)
  Gossip state: Anti-entropy cycle synced 1.2s ago.`;
    },
    warren: () => {
      return `[The Warren Swarm Index]
  Search results for files (3 matches):
    - <span class="text-white">rabbit://7d8a9e...3f2a/alice_in_wonderland_1865.pdf</span> (Size: 1.4 MB)
      Bao Hash: <span class="text-glow">a2b1c4e8...</span> | Seeds: 14 | Leechers: 1
    - <span class="text-white">rabbit://4f2c8a...a89e/matrix_code_emulator_v2.iso</span> (Size: 640 MB)
      Bao Hash: <span class="text-glow">f9a8d7c6...</span> | Seeds: 9 | Leechers: 0
    - <span class="text-white">rabbit://9e8f7d...5c2b/pirate_radio_synthwave_vol4.ogg</span> (Size: 85.3 MB)
      Bao Hash: <span class="text-glow">7c8d9e0f...</span> | Seeds: 22 | Leechers: 3`;
    },
    stampede: () => {
      setTimeout(() => {
        printTerminalDirectLine("Driving 100 concurrent mock sessions over QUIC channels...", "text-muted");
      }, 500);
      
      setTimeout(() => {
        printTerminalDirectLine("Measuring packet RTT latencies and payload delivery stats...", "text-muted");
      }, 1500);

      setTimeout(() => {
        printTerminalDirectLine(`\n[Warren Stampede Benchmark Results]
  - Target:       wonderland.co (ws://127.0.0.1:4654)
  - Sessions:     100 (100% QUIC streams)
  - Avg Latency:  P50: 12ms | P95: 24ms | P99: 38ms
  - Packet Loss:  0.00%
  - Throughput:   4.2 GB/s inbound | 8.9 GB/s outbound (tokio-worker threadpool)
  - Message rate: 6,400 chat messages/sec | 1,280 file slice requests/sec
  
  Benchmark complete. RHP core load performance: EXCELLENT.`, "text-glow-green");
      }, 2500);

      return "Initializing load testing harness (warren-stampede)...";
    },
    download: () => {
      return `[RabbitHole Software Downloads]
  - <span class="text-glow-green">burrow server</span>    : cargo install rabbithole-burrow
  - <span class="text-glow-green">rabbit cli</span>       : cargo install rabbithole-cli
  - <span class="text-glow-green">rabbit-tui</span>       : cargo install rabbithole-tui
  - <span class="text-glow-green">web app (leptos)</span> : served via 'burrow --http'
  
  Explore full setup instructions in <span class="text-white">#get-started</span> or view the GitHub code repository at:
  <a href="https://github.com/mirrorward/rabbithole" target="_blank" class="glow-link-green">https://github.com/mirrorward/rabbithole</a>`;
    },
    rabbit: () => {
      const quotes = [
        `"But I don’t want to go among mad people," Alice remarked.\n"Oh, you can’t help that," said the Cat: "we’re all mad here. I’m mad. You’re mad."\n"How do you know I’m mad?" said Alice.\n"You must be," said the Cat, "or you wouldn’t have come here."`,
        `"Begin at the beginning," the King said gravely, "and go on till you come to the end: then stop."`,
        `"Curiouser and curiouser!" cried Alice (she was so much surprised, that for the moment she quite forgot how to speak good English).`,
        `"If you don't know where you want to go, then it doesn't much matter which way you walk."`,
        `   \\    /\\\n    )  ( ')\n   (  /  )\n    \\(__)|   <- Follow the white rabbit.`
      ];
      return quotes[Math.floor(Math.random() * quotes.length)];
    },
    matrix: () => {
      if (window.setMatrixTheme) {
        window.setMatrixTheme('green');
        return "Green Pill loaded. Matrix stream theme activated.";
      }
      return "Matrix rain engine unavailable.";
    },
    mirrors: () => {
      if (window.setMatrixTheme) {
        window.setMatrixTheme('cyan-purple');
        return "Mirror optics initialized. Cyber-mystical gradients active.";
      }
      return "Mirror engine unavailable.";
    }
  };

  // Customizable chat lobby responses based on active burrow connection
  const chatResponsesByBurrow = {
    "alice@wonderland": [
      { name: "Alice", text: "Curiouser and curiouser! Have you seen the gossip packets yet?", color: 'text-purple' },
      { name: "Cheshire", text: "We're all mad here. Did you notice my smile stays when I fade?", color: '' },
      { name: "MadHatter", text: "It's always tea-time, and we've no time to wash the things between whiles!", color: 'text-purple' }
    ],
    "mad-hatter@tea-party": [
      { name: "MadHatter", text: "Clean cup! Clean cup! Move down, move down!", color: 'text-purple' },
      { name: "MarchHare", text: "It wasn't very civil of you to sit down without being invited.", color: '' },
      { name: "Dormouse", text: "Twinkle, twinkle, little bat... (yawning)", color: 'text-muted' }
    ],
    "chesire@woods": [
      { name: "Cheshire", text: "I'm not crazy. My reality is just different than yours.", color: '' },
      { name: "Cheshire", text: "A dog growls when it's angry, and wags its tail when it's pleased. Now I growl when I'm pleased, and wag my tail when I'm angry. Therefore I'm mad.", color: '' }
    ],
    "neo@zion": [
      { name: "Neo", text: "I know you're out there. I can feel you now.", color: 'text-green' },
      { name: "Morpheus", text: "Zion is our home. The machines are swarming the tunnels.", color: 'text-green' },
      { name: "Trinity", text: "The gate is secured. Keep checking the Warren lists.", color: 'text-green' }
    ],
    "trinity@matrix-dock": [
      { name: "Trinity", text: "I know why you're here, Neo. I know what you've been doing.", color: 'text-green' },
      { name: "Neo", text: "I need an exit. Is there a tunnel nearby?", color: 'text-green' }
    ],
    "red-queen@court": [
      { name: "RedQueen", text: "Off with their heads! Banned nodes will never return!", color: 'text-purple' },
      { name: "WhiteRabbit", text: "Oh dear! I shall be too late! The Queen will have me executed!", color: 'text-muted' }
    ],
    "white-rabbit@late-run": [
      { name: "WhiteRabbit", text: "No time to say hello, goodbye, I'm late, I'm late, I'm late!", color: 'text-muted' },
      { name: "MarchHare", text: "The clocks are all synced with the gossip anti-entropy.", color: '' }
    ],
    "keymaker@source": [
      { name: "Keymaker", text: "Only the Keymaker can open the door to the source.", color: 'text-green' },
      { name: "Morpheus", text: "We need the keys before the system resets.", color: 'text-green' }
    ],
    "morpheus@nebuchadnezzar": [
      { name: "Morpheus", text: "This is your last chance. After this, there is no turning back.", color: 'text-green' },
      { name: "Link", text: "Operator trace is stable. Sending you the download coordinates.", color: '' }
    ],
    "march-hare@unbirthday": [
      { name: "MarchHare", text: "Happy unbirthday! Let's toss a new mail packet!", color: '' },
      { name: "MadHatter", text: "Two days slow! I told you butter wouldn't suit the works!", color: 'text-purple' }
    ]
  };

  const defaultChatResponses = [
    { name: "Operator", text: "Welcome to the rabbit hole lobby. Secure tunnel active.", color: 'text-green' },
    { name: "Guest_942", text: "Anyone else running Telnet Door games on wave 14?", color: '' }
  ];

  function handleCommand(cmdLine) {
    const rawCmd = cmdLine.trim();
    if (!rawCmd) return;

    const userLine = document.createElement('div');
    userLine.className = 'terminal-line';
    userLine.innerHTML = `<span class="terminal-prompt">${esc(promptIndicator.textContent)}</span> <span class="text-white">${esc(rawCmd)}</span>`;
    output.appendChild(userLine);

    const parts = rawCmd.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    let outputText = '';

    if (terminalState === 'auth_user') {
      currentUser = rawCmd;
      terminalState = 'auth_password';
      outputText = `Password for persona '${esc(currentUser)}':\n<span class="text-muted">(input hidden - type 'wonderland')</span>`;
      input.type = 'password';
      promptIndicator.textContent = `[${currentUser}@${activeBurrow} AUTH]:`;
    } 
    else if (terminalState === 'auth_password') {
      const password = rawCmd;
      input.type = 'text';
      if (password.toLowerCase() === 'wonderland') {
        terminalState = 'chat_lobby';
        promptIndicator.textContent = `[${currentUser}@${activeBurrow} lobby]:`;
        outputText = `\nAuthentication successful! Key pair enrolled.\nLogged in as <span class="text-glow-green">${esc(currentUser)}</span>.\n\nType message to chat, or '<span class="text-white">exit</span>' to close session.`;

        setTimeout(() => {
          printTerminalDirectLine(`[System Operator]: Welcomed persona '${esc(currentUser)}' to the chat lobby.`, 'text-muted');
        }, 1000);
      } else {
        terminalState = 'normal';
        promptIndicator.textContent = `guest@rabbithole:~$`;
        outputText = `❌ Authentication failed: password mismatch.\nConnection closed. Resetting connection.`;
      }
    } 
    else if (terminalState === 'chat_lobby') {
      if (command === 'exit' || command === '/exit') {
        terminalState = 'normal';
        promptIndicator.textContent = `guest@rabbithole:~$`;
        outputText = `Connection closed. Logged out of Burrow.`;
      } else {
        outputText = null;
        
        const delay = Math.floor(Math.random() * 800) + 400;
        setTimeout(() => {
          const responses = chatResponsesByBurrow[activeBurrow] || defaultChatResponses;
          const resp = responses[Math.floor(Math.random() * responses.length)];
          const chatLine = document.createElement('div');
          chatLine.className = 'terminal-line';
          chatLine.innerHTML = `<span class="hl-name ${resp.color}">${resp.name}:</span> ${resp.text}`;
          output.appendChild(chatLine);
          output.scrollTop = output.scrollHeight;
        }, delay);
      }
    } 
    else {
      if (command === 'clear') {
        output.innerHTML = '';
        input.value = '';
        return;
      }
      else if (command === 'connect') {
        let targetBurrow = args[0] || 'alice@wonderland';
        const matched = LIVE_STATE.burrows.find(b => b.name === targetBurrow);
        if (matched && matched.status === 'online') {
          terminalState = 'auth_user';
          activeBurrow = matched.name;
          outputText = `Connecting to ${esc(matched.wsUri)} ... <span class="text-glow-green">CONNECTED</span>\nArgon2id login parameters loaded.\nEnter username (try 'alice'):`;
          promptIndicator.textContent = `[username]:`;
        } else if (matched && matched.status !== 'online') {
          outputText = `❌ Error: Cannot connect to '${esc(targetBurrow)}'. Host is offline.`;
        } else {
          terminalState = 'auth_user';
          activeBurrow = targetBurrow;
          outputText = `Connecting to ws://${esc(targetBurrow)} ... <span class="text-glow-green">CONNECTED</span>\nArgon2id login parameters loaded.\nEnter username (try 'alice'):`;
          promptIndicator.textContent = `[username]:`;
        }
      }
      else if (commands[command]) {
        outputText = commands[command]();
      } 
      else {
        outputText = `Command not found: <span class="text-white">${esc(command)}</span>. Type '<span class="text-glow-green">help</span>' for a list of endpoints.`;
      }
    }

    if (outputText !== null && outputText !== undefined) {
      const respLine = document.createElement('div');
      respLine.className = 'terminal-line';
      respLine.innerHTML = outputText;
      output.appendChild(respLine);
    }

    output.scrollTop = output.scrollHeight;
    input.value = '';
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleCommand(input.value);
    }
  });
}

/* ----------------------------------------------------
   9. IntersectionObserver Scroll Reveal Fallback
   ---------------------------------------------------- */
function initScrollFallback() {
  // Reduced motion: no reveal choreography at all — content is simply visible
  if (REDUCED_MOTION.matches) return;
  // Native scroll-driven animations handle the reveal (CSS path in style.css)
  if (CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) return;

  // The hidden state only ever applies once JS has confirmed it will reveal,
  // so no-JS users always see everything
  document.documentElement.classList.add('no-scroll-timeline');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      // Very tall sections may never reach the 15% ratio, so also reveal
      // once a viewport-significant slice of the element is on screen
      const tallSlice = entry.intersectionRect.height >= window.innerHeight * 0.4;
      if (entry.intersectionRatio >= 0.15 || tallSlice) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: [0, 0.05, 0.1, 0.15] });

  document.querySelectorAll('.scroll-animate').forEach((el) => observer.observe(el));
}

/* ----------------------------------------------------
   10. Light/Dark/System Theme Switcher Controller
   ---------------------------------------------------- */
function initThemeSwitcher() {
  const btn = document.getElementById('theme-switch-btn');
  if (!btn) return;

  const iconEl = btn.querySelector('.theme-btn-icon') || btn.querySelector('.theme-icon');
  const textEl = btn.querySelector('.theme-btn-text') || btn.querySelector('.theme-text');

  const themes = ['system', 'light', 'dark'];
  
  function updateSwitcherUI(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    safeStorage.set('rabbithole-theme', theme);
    const label = theme.charAt(0).toUpperCase() + theme.slice(1);
    btn.setAttribute('aria-label', `Color theme: ${label}. Switch theme`);
    btn.title = `Theme: ${label}`;
    
    if (theme === 'system') {
      if (iconEl) iconEl.textContent = '🌓';
      if (textEl) textEl.textContent = 'SYSTEM';
    } else if (theme === 'light') {
      if (iconEl) iconEl.textContent = '☀️';
      if (textEl) textEl.textContent = 'LIGHT';
    } else if (theme === 'dark') {
      if (iconEl) iconEl.textContent = '🌙';
      if (textEl) textEl.textContent = 'DARK';
    }
  }

  const activeTheme = safeStorage.get('rabbithole-theme') || 'system';
  updateSwitcherUI(activeTheme);

  btn.addEventListener('click', () => {
    const current = safeStorage.get('rabbithole-theme') || 'system';
    const nextIndex = (themes.indexOf(current) + 1) % themes.length;
    const nextTheme = themes[nextIndex];
    updateSwitcherUI(nextTheme);
  });
}
