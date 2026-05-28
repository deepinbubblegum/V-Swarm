import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

interface Torrent {
  id: string;
  title: string;
  seeders: number;
  leechers: number;
  fileSize: string;
  magnetUri?: string;
}

const BITMAGNET_API = "https://bitmagnet.hyperzens.com/graphql";

const SEARCH_QUERY = `
  {
    torrentContent {
      search(input: {
        facets: {
          contentType: { filter: xxx }
        },
        orderBy: [
          { field: seeders, descending: true }
        ]
      }) {
        items {
          torrent {
            name
            size
            infoHash
            seeders
            leechers
            fileTypes
            hasFilesInfo
            magnetUri
          }
        }
      }
    }
  }
`;

async function fetchTorrents(): Promise<Torrent[]> {
  const response = await fetch(BITMAGNET_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: SEARCH_QUERY }),
  });

  const data = await response.json();

  if (data.errors) {
    throw new Error(data.errors[0].message);
  }

  return data.data?.torrentContent?.search?.items?.map((item: any) => ({
    id: item.torrent.infoHash,
    title: item.torrent.name,
    seeders: item.torrent.seeders ?? 0,
    leechers: item.torrent.leechers ?? 0,
    fileSize: formatFileSize(item.torrent.size),
    magnetUri: item.torrent.magnetUri,
  })) ?? [];
}

function formatFileSize(bytes: number | string): string {
  if (!bytes) return "Unknown";
  const num = typeof bytes === "string" ? parseInt(bytes) : bytes;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let unitIndex = 0;
  let size = num;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

export default function TorrentList() {
  const [torrents, setTorrents] = useState<Torrent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetchTorrents()
      .then(setTorrents)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to fetch"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  async function handlePlay(torrent: Torrent) {
    setPlayingId(torrent.id);
    try {
      await invoke<string>("stream_torrent", { infoHash: torrent.id });
      setToast(`Playing: ${torrent.title}`);
    } catch (err) {
      console.error("Failed to play torrent:", err);
      setToast(`Error: ${err}`);
    } finally {
      setPlayingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white relative overflow-x-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/20 via-transparent to-amber-950/10 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/10 via-transparent to-transparent pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 px-4 pt-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight mb-1">
          <span className="bg-gradient-to-r from-cyan-400 to-cyan-200 bg-clip-text text-transparent">
            V-Swarm
          </span>
        </h1>
        <p className="text-gray-400 text-xs">Stream torrents sequentially</p>
      </header>

      {/* Error state */}
      {error && (
        <div className="relative z-10 mx-4 mb-4 p-3 bg-red-950/30 border border-red-800/50 rounded-xl">
          <p className="text-red-400 text-xs">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="relative z-10 px-4 text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-cyan-900/40 to-amber-900/40 mb-4">
            <svg className="w-8 h-8 text-cyan-400 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <p className="text-gray-500 text-sm">Loading torrents...</p>
        </div>
      )}

      {/* Results */}
      {!loading && torrents.length > 0 && (
        <div className="relative z-10 px-4 pb-6">
          <p className="text-gray-500 text-xs mb-3">{torrents.length} torrents</p>
          <div className="space-y-3">
            {torrents.map((torrent, index) => (
              <div
                key={torrent.id}
                className="group relative"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Glow border */}
                <div className="absolute -inset-px bg-gradient-to-r from-cyan-500/20 via-transparent to-amber-500/20 rounded-xl opacity-0 group-hover:opacity-100 transition duration-300 blur-sm" />

                {/* Card */}
                <div className="relative bg-[#12121a] rounded-xl border border-gray-800/50 p-3 hover:border-gray-700/50 transition-all duration-200">
                  <div className="flex items-start gap-3">
                    {/* Thumbnail placeholder */}
                    <div className="relative flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-gradient-to-br from-gray-800 to-gray-900 overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <svg className="w-6 h-6 sm:w-8 sm:h-8 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </div>
                      {/* Play overlay */}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/90 flex items-center justify-center">
                          <svg className="w-3 h-3 sm:w-4 sm:h-4 text-black ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-white font-medium text-sm sm:text-base leading-snug line-clamp-2 mb-1.5 sm:mb-2">
                        {torrent.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="flex items-center gap-1 text-green-400">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                          </svg>
                          {formatNumber(torrent.seeders)}
                        </span>
                        <span className="flex items-center gap-1 text-red-400">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
                          </svg>
                          {formatNumber(torrent.leechers)}
                        </span>
                        <span className="text-gray-500">
                          {torrent.fileSize}
                        </span>
                      </div>
                    </div>

                    {/* Play button */}
                    <button
                      onClick={() => handlePlay(torrent)}
                      disabled={playingId === torrent.id}
                      className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 flex items-center justify-center transition-all duration-200 shadow-lg shadow-cyan-500/30 hover:shadow-cyan-400/40 hover:scale-105 active:scale-95 disabled:opacity-50"
                    >
                      {playingId === torrent.id ? (
                        <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-6 left-4 right-4 z-50">
          <div className="bg-gray-900 border border-gray-700 text-white text-sm px-4 py-3 rounded-xl shadow-lg text-center">
            {toast}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .space-y-3 > div {
          animation: fadeInUp 0.4s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}
