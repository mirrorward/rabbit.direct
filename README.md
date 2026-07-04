# RabbitHole Directory & Showcase 🕳️🐇

> **rabbit.direct** — A modern Rust revival of the golden age of online communities: Hotline, KDX, BBSes, and AOL. One server, many doors.

This repository hosts the code for the **RabbitHole Showcase & Looking Glass Directory** (`rabbit.direct`), the central hub for the RabbitHole network. Built as a highly interactive, cyber-mystical Single-Page Application (SPA), it embodies the design language of **Mirrorward** and helps users discover active Burrows, download clients, and join the decentralized collective.

🌐 **Production Site**: [rabbit.direct](https://rabbit.direct) (Aliases: [rabbithole.directory](https://rabbithole.directory) | [rabbithole.direct](https://rabbithole.direct))

---

## Features

### 1. The Looking Glass Tracker Directory
An embedded, filterable status list of active, self-certifying Burrows gossiping over the UDP anti-entropy network.
* **Cryptographic Inspection**: Look inside individual server descriptors, inspect Ed25519 identity keys, and review active connection strings (QUIC, WebSockets, Telnet).
* **On-the-Fly Verification**: Click to mathematically verify the Blake3-Ed25519 signature of any Burrow's descriptor.
* **7-Day Uptime Sparklines**: Visualizes network status telemetry and uptime metrics using dynamic SVG sparklines.

### 2. In-Browser CLI Terminal Client
A fully simulated virtual CLI client mimicking the official `rabbit` client shell.
* **Burrow Connection Hook**: Clicking "Connect via Console" on any active Burrow in the directory automatically scrolls to the console and initiates a connection prompt (`ws://[burrow_uri]:4654`).
* **Persona Authentication**: Sign in (e.g. username `alice`, password `wonderland`) to enter the chat lobby and talk with virtual network personas (Neo, Morpheus, Hatter, Cheshire, etc.) specific to each Burrow.
* **Commands**: Run standard commands like `help`, `status`, `tunnels`, `warren`, `download`, `matrix`, `mirrors`, and `clear` to control console themes and queries.

### 3. Architecture Showcase
Introduces the core concepts of the RabbitHole protocol (RHP):
* **Burrows**: The self-hosted, sovereign node daemon written in Rust.
* **Tunnels**: Peered server-to-server (S2S) secure replication links.
* **The Warren**: Bao-verified, work-stealing P2P file swarming.
* **Legacy Doors**: Backwards compatibility gate listeners for Telnet BBS (with ZMODEM & Door games), Hotline, Finger (RFC 1288), Icecast Radio (ICY DJ feeds), and NNTP/FidoNet newsfeeds.

---

## Technology Stack

* **Structure**: Semantic HTML5 (incorporating standard ARIA states and `<dialog closedby="any">` for dismissible overlays)
* **Styling**: Modern vanilla CSS (OKLCH color system, glassmorphism templates, CSS view timelines for scroll-driven reveals)
* **Logic**: Vanilla ES Modules (canvas-based matrix rain, terminal emulator state engine, Gossip filter)
* **Build System**: [Vite](https://vite.dev) (asset bundling)
* **Deployment**: [Vercel](https://vercel.com)

---

## Local Development

### Prerequisites
* **Node.js** (v18+)
* **npm**

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/mirrorward/rabbit.direct.git
   cd rabbit.direct
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Spin up the local Vite development server:
   ```bash
   npm run dev
   ```

4. Build the optimized production assets:
   ```bash
   npm run build
   ```

---

## Deployment & Domains

The project is configured for serverless hosting on Vercel:

* **Production CLI Deploy Command**: 
  ```bash
  npx vercel --prod
  ```

* **Configured Domains**:
  * `rabbithole.directory`
  * `rabbit.direct`
  * `rabbithole.direct`

* **DNS Setup**: 
  To delegate your custom domain, set an `A` record pointing `@` to `76.76.21.21`.

---

## Organization & Origin

RabbitHole is a flagship collective project under **Mirrorward**. Learn more about Mirrorward's cyber-mystical manifesto and software stack at:

🔗 [mirrorward.co](https://mirrorward.co)
