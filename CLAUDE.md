# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

- **Name:** V-Swarm
- **Type:** Mobile Android application for streaming video torrents sequentially
- **Stack:** Tauri v2, Rust (backend), React 19 + TypeScript (frontend), Tailwind CSS v4, Vite 7
- **External API:** Bitmagnet GraphQL at `https://bitmagnet.hyperzens.com/graphql`

## Development Commands

```bash
# Frontend only (Vite dev server)
npm run dev

# Full Tauri Android development (recommended)
npm run tauri android dev

# Production build
npm run build        # Frontend build
npm run tauri build # Full Tauri production build

# Tauri CLI
npm run tauri <command>  # android dev, android build, build, etc.
```

## Architecture

### Frontend (`src/`)
- React 19 functional components with hooks
- Tailwind CSS v4 via `@tailwindcss/vite` plugin
- Tauri IPC via `@tauri-apps/api/core` `invoke()` for Rust communication
- Entry: `src/main.tsx` → `src/App.tsx`
- Components: `src/components/`

### Backend (`src-tauri/`)
- **Rust library** (`src-tauri/src/lib.rs`): Tauri app builder, commands registered via `#[tauri::command]`
- **Rust binary** (`src-tauri/src/main.rs`): Entry point, calls `v_swarm_lib::run()`
- Tauri mobile entry: `#[cfg_attr(mobile, tauri::mobile_entry_point)]`

### Tauri Configuration
- Config: `src-tauri/tauri.conf.json`
- Mobile app identifier: `com.hyperzens.v-swarm`
- Dev server: port 1420, strict port enforcement

### Frontend-Backend Communication
Commands are defined in Rust with `#[tauri::command]` and invoked from React via:
```typescript
import { invoke } from "@tauri-apps/api/core";
await invoke("command_name", { param: value });
```

## Bitmagnet GraphQL

When querying Bitmagnet for torrents, use this structure:
```graphql
{
  torrentContent {
    search(input: {
      facets: {
        contentType: { filter: xxx }
      },
      orderBy: [{ field: seeders, descending: true }]
    }) {
      items {
        torrent {
          name
          size
          infoHash
          seeders
          leechers
          magnetUri
        }
      }
    }
  }
}
```

## Key Files

| Path | Purpose |
|------|---------|
| `src-tauri/src/lib.rs` | Rust Tauri builder, commands |
| `src-tauri/src/main.rs` | Rust binary entry |
| `src-tauri/tauri.conf.json` | Tauri/app configuration |
| `src-tauri/Cargo.toml` | Rust dependencies |
| `vite.config.ts` | Vite + Tailwind configuration |
| `src/App.tsx` | Main React component |
| `src/components/TorrentList.tsx` | Torrent list UI component |

## IDE Setup

- **VS Code** + [Tauri VS Code extension](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
