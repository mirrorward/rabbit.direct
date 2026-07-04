// ==========================================================================
// RABBITHOLE INTEGRATED CORE ENGINE
// Handles Theme, Matrix Canvas, Interactive Portal, Legacy Tabs,
// Looking Glass Directory rendering, Wishing Well requests, and CLI Terminal connection loop.
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  initThemeSwitcher();
  initMobileMenu();
  initMatrixRain();
  initPortal();
  initLegacyTabs();
  initTerminal();      // Must initialize terminal before Looking Glass so terminalConnectTo is available
  initLookingGlass();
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

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('active');
      mainNav.classList.toggle('active');
    });

    // Close menu when clicking a link
    mainNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        mainNav.classList.remove('active');
      });
    });
  }
}

/* ----------------------------------------------------
   2. Matrix Rain Background Effect (Alice + Cyberspace)
   ---------------------------------------------------- */
function initMatrixRain() {
  const canvas = document.getElementById('matrix-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  
  // Set canvas size
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Characters mix (Matrix code + Alice symbols)
  const charString = "010101ABCDEFGHIJKLMNOPQRSTUVWXYZ♣♦♥♠★☉☿♀♁♂♃♄♅♆♇🪞🐇🕰️🗝️☕🃏";
  const chars = charString.split('');
  
  const fontSize = 14;
  let columns = Math.floor(canvas.width / fontSize);
  let drops = Array(columns).fill(1);

  // Re-calculate columns on resize
  window.addEventListener('resize', () => {
    columns = Math.floor(canvas.width / fontSize);
    drops = Array(columns).fill(1);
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

  setInterval(draw, 33);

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
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const panelId = btn.getAttribute('aria-controls');
      const targetPanel = document.getElementById(panelId);
      if (targetPanel) targetPanel.classList.add('active');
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
      tabJson.classList.remove('active');
      panelInfo.classList.add('active');
      panelJson.classList.remove('active');
    });

    tabJson.addEventListener('click', () => {
      tabJson.classList.add('active');
      tabInfo.classList.remove('active');
      panelJson.classList.add('active');
      panelInfo.classList.remove('active');
    });
  }

  function renderDirectory() {
    listContainer.innerHTML = '';
    
    const filtered = BURROWS_DATA.filter(burrow => {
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
    const heroCounter = document.getElementById('stat-burrows-counter');
    if (heroCounter) {
      heroCounter.textContent = filtered.filter(b => b.status === 'online').length;
    }

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="glassmorphic" style="padding: 3rem; text-align: center; color: var(--text-muted); font-family: var(--font-mono);">
          ⚠️ NO ACTIVE BURROWS FOUND GOSSIPING IN COORD CELL
        </div>
      `;
      return;
    }

    filtered.forEach(burrow => {
      const row = document.createElement('div');
      row.className = 'burrow-row glassmorphic hover-glow-' + (burrow.status === 'online' ? 'green' : 'purple');
      
      const sparkPath = generateSparklinePath(burrow.sparkline);
      const sparkColor = burrow.status === 'online' ? 'var(--accent-green)' : 'oklch(50% 0.1 20)';

      let serviceBadges = '';
      burrow.listeners.forEach(lis => {
        const isCore = ["quic", "ws", "tunnels"].includes(lis);
        serviceBadges += `<span class="srv-badge ${isCore ? 'active-srv' : ''}">${lis.toUpperCase()}</span>`;
      });

      row.innerHTML = `
        <div class="burrow-indicator-wrapper">
          <span class="burrow-indicator ${burrow.status}"></span>
        </div>
        <div class="burrow-info-col">
          <span class="burrow-name">${burrow.name} <span style="font-size: 0.75rem; font-weight: normal; color: var(--text-muted);">by ${burrow.sysop}</span></span>
          <span class="burrow-desc">${burrow.description}</span>
        </div>
        <div class="badges-container">
          ${serviceBadges}
        </div>
        <div class="sparkline-container">
          <span class="sparkline-label">7D UPTIME: ${burrow.uptime}</span>
          <svg class="sparkline-svg" viewBox="0 0 100 20" style="width: 80px; height: 20px;">
            <path d="${sparkPath}" stroke="${sparkColor}" fill="none" stroke-width="1.5"></path>
          </svg>
        </div>
        <div>
          <button class="btn btn-secondary inspect-btn" style="padding: 0.4rem 1rem; font-size: 0.8rem;" data-name="${burrow.name}">Inspect</button>
        </div>
      `;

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
  }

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

    const rawJsonPayload = {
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
      }
    };
    document.getElementById('descriptor-json-raw').textContent = JSON.stringify(rawJsonPayload, null, 2);

    verifyBtn.onclick = () => {
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying Blake3 Hash...';
      
      const modalContent = modal.querySelector('.modal-content');
      modalContent.classList.add('verify-flash');

      setTimeout(() => {
        verifyBtn.textContent = '✓ Signature Valid';
        verifyBtn.className = 'btn btn-secondary text-glow-green';
        modalContent.classList.remove('verify-flash');
        
        printTerminalDirectLine(`\n[Looking Glass] Verified descriptor for '${burrow.name}'. Cryptographic signature: VALID.`);
      }, 700);
    };

    connectBtn.onclick = () => {
      closeModal();
      if (window.terminalConnectTo && burrow.status === 'online') {
        window.terminalConnectTo(burrow.name, burrow.wsUri);
      } else if (burrow.status !== 'online') {
        printTerminalDirectLine(`\n❌ Error: Cannot connect to '${burrow.name}'. Host is offline.`, 'text-glow');
        document.getElementById('console').scrollIntoView({ behavior: 'smooth' });
      }
    };

    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
    }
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
   6. Wishing Well Logic
   ---------------------------------------------------- */
function initWishingWell() {
  const listContainer = document.getElementById('wishes-list');
  const form = document.getElementById('new-wish-form');
  if (!listContainer) return;

  // Load from localStorage or use defaults
  let wishes = JSON.parse(localStorage.getItem('rh-wishes'));
  if (!wishes || wishes.length === 0) {
    wishes = [...DEFAULT_WISHES];
  }

  function saveWishes() {
    localStorage.setItem('rh-wishes', JSON.stringify(wishes));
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
          <button class="wish-vote-btn" data-id="${wish.id}" aria-label="Upvote request">▲</button>
          <span class="wish-votes-count">${wish.votes}</span>
        </div>
        <div class="wish-details">
          <h4 style="font-weight: 600; font-size: 1.05rem; margin-bottom: 0.25rem;">${wish.title}</h4>
          <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.4;">${wish.desc}</p>
          <div class="wish-meta">
            <span class="srv-badge active-srv" style="font-size: 0.65rem;">${wish.category.toUpperCase()}</span>
            <span class="wish-status-badge ${wish.status}">${wish.status.toUpperCase()}</span>
            <span style="font-size: 0.72rem; color: var(--text-muted); font-family: var(--font-mono); margin-left: auto;">📡 Seeding: ${wish.seeding.join(', ')}</span>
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
          
          if (window.printTerminalDirectLine) {
            window.printTerminalDirectLine(`\n[Wishing Well] Cast consensus vote for request '${found.title}' (+1). Current tally: ${found.votes}`);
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
        window.printTerminalDirectLine(`\n[Wishing Well] Broadcasted new request descriptor: '${newWish.title}'. Syncing to gossip pool...`);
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
    connLine.innerHTML = `Connecting to ${wsUri} ... <span class="text-glow-green">CONNECTED</span>\nArgon2id KDF parameters loaded.\nEnter username (try 'alice'):`;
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
    userLine.innerHTML = `<span class="terminal-prompt">${promptIndicator.textContent}</span> <span class="text-white">${rawCmd}</span>`;
    output.appendChild(userLine);

    const parts = rawCmd.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    let outputText = '';

    if (terminalState === 'auth_user') {
      currentUser = rawCmd;
      terminalState = 'auth_password';
      outputText = `Password for persona '${currentUser}':\n<span class="text-muted">(input hidden - type 'wonderland')</span>`;
      input.type = 'password';
      promptIndicator.textContent = `[${currentUser}@${activeBurrow} AUTH]:`;
    } 
    else if (terminalState === 'auth_password') {
      const password = rawCmd;
      input.type = 'text';
      if (password.toLowerCase() === 'wonderland') {
        terminalState = 'chat_lobby';
        promptIndicator.textContent = `[${currentUser}@${activeBurrow} lobby]:`;
        outputText = `\nAuthentication successful! Key pair enrolled.\nLogged in as <span class="text-glow-green">${currentUser}</span>.\n\nType message to chat, or '<span class="text-white">exit</span>' to close session.`;
        
        setTimeout(() => {
          printTerminalDirectLine(`[System Operator]: Welcomed persona '${currentUser}' to the chat lobby.`, 'text-muted');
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
        const matched = BURROWS_DATA.find(b => b.name === targetBurrow);
        if (matched && matched.status === 'online') {
          terminalState = 'auth_user';
          activeBurrow = matched.name;
          outputText = `Connecting to ${matched.wsUri} ... <span class="text-glow-green">CONNECTED</span>\nArgon2id login parameters loaded.\nEnter username (try 'alice'):`;
          promptIndicator.textContent = `[username]:`;
        } else if (matched && matched.status !== 'online') {
          outputText = `❌ Error: Cannot connect to '${targetBurrow}'. Host is offline.`;
        } else {
          terminalState = 'auth_user';
          activeBurrow = targetBurrow;
          outputText = `Connecting to ws://${targetBurrow} ... <span class="text-glow-green">CONNECTED</span>\nArgon2id login parameters loaded.\nEnter username (try 'alice'):`;
          promptIndicator.textContent = `[username]:`;
        }
      }
      else if (commands[command]) {
        outputText = commands[command]();
      } 
      else {
        outputText = `Command not found: <span class="text-white">${command}</span>. Type '<span class="text-glow-green">help</span>' for a list of endpoints.`;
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
  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) {
    const observerOptions = {
      root: null,
      threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const ratio = entry.intersectionRatio;
          entry.target.style.opacity = Math.min(ratio * 1.5, 1);
          const translateY = (1 - ratio) * 40;
          entry.target.style.transform = `translateY(${translateY}px)`;
          entry.target.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        } else {
          entry.target.style.opacity = '0';
          entry.target.style.transform = 'translateY(40px)';
        }
      });
    }, observerOptions);

    document.querySelectorAll('.scroll-animate').forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(40px)';
      observer.observe(el);
    });
  }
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
    localStorage.setItem('rabbithole-theme', theme);
    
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

  const activeTheme = localStorage.getItem('rabbithole-theme') || 'system';
  updateSwitcherUI(activeTheme);

  btn.addEventListener('click', () => {
    const current = localStorage.getItem('rabbithole-theme') || 'system';
    const nextIndex = (themes.indexOf(current) + 1) % themes.length;
    const nextTheme = themes[nextIndex];
    updateSwitcherUI(nextTheme);
  });
}
