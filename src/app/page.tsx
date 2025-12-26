"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DealCard from "@/components/DealCard";
import { RefreshCw, Search, Filter, X } from "lucide-react";
import { useState, useEffect } from "react";

interface CrawlProgress {
  status: "running" | "completed" | "failed";
  currentCrawler?: string;
  totalCrawlers: number;
  completedCrawlers: number;
  elapsedTime: number;
  totalDealsAdded: number;
  totalDealsUpdated: number;
  crawlerResults?: Array<{
    name: string;
    status: "success" | "failed";
    dealsFound: number;
    added: number;
    updated: number;
    duration: number;
  }>;
}

const CRAWLER_OPTIONS = ["AppSumo", "DealNews", "YesStyle", "Pitchground", "StackSocial"];

export default function Home() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [crawlProgress, setCrawlProgress] = useState<CrawlProgress | null>(null);
  const [selectedCrawlers, setSelectedCrawlers] = useState<Set<string>>(
    new Set(CRAWLER_OPTIONS)
  );
  const [showCrawlerSelector, setShowCrawlerSelector] = useState(false);

  // Debounce search input (500ms delay for better UX)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  const { data: deals, isLoading, error } = useQuery({
    queryKey: ["deals", sourceFilter, debouncedSearch],
    queryFn: async () => {
      const url = new URL("/api/deals", window.location.origin);
      if (sourceFilter !== "All") {
        url.searchParams.append("source", sourceFilter);
      }
      if (debouncedSearch.trim()) {
        url.searchParams.append("search", debouncedSearch);
      }
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Failed to fetch deals");
      return res.json();
    },
  });

  const crawlMutation = useMutation({
    mutationFn: async () => {
      setCrawlProgress({
        status: "running",
        totalCrawlers: selectedCrawlers.size,
        completedCrawlers: 0,
        elapsedTime: 0,
        totalDealsAdded: 0,
        totalDealsUpdated: 0,
      });

      const res = await fetch("/api/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          crawlers: Array.from(selectedCrawlers),
        }),
      });
      if (!res.ok) throw new Error("Crawl failed");
      return res.json();
    },
    onSuccess: (data) => {
      setCrawlProgress({
        status: "completed",
        totalCrawlers: 5,
        completedCrawlers: 5,
        elapsedTime: data.duration,
        totalDealsAdded: data.added,
        totalDealsUpdated: data.updated,
      });
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      setTimeout(() => setCrawlProgress(null), 3000);
    },
    onError: () => {
      setCrawlProgress({
        status: "failed",
        totalCrawlers: 5,
        completedCrawlers: 0,
        elapsedTime: 0,
        totalDealsAdded: 0,
        totalDealsUpdated: 0,
      });
      setTimeout(() => setCrawlProgress(null), 3000);
    },
  });

  return (
    <main className="min-h-screen pb-20">
      <header className="header">
        <div className="container header-content">
          <div className="logo-section">
            <h1 className="logo-text">Deal<span>Tracker</span></h1>
            <p className="logo-sub">Global Discount monitor</p>
          </div>
          
          <div className="controls">
            <button
              className="crawler-selector-toggle"
              onClick={() => setShowCrawlerSelector(!showCrawlerSelector)}
              title="Select which crawlers to run"
            >
              <Filter size={18} />
            </button>
            <button
              className={`sync-button ${crawlMutation.isPending ? 'loading' : ''}`}
              onClick={() => crawlMutation.mutate()}
              disabled={crawlMutation.isPending}
            >
              <RefreshCw size={18} />
              {crawlMutation.isPending ? "Syncing..." : "Sync Deals"}
            </button>
          </div>
        </div>
      </header>

      {showCrawlerSelector && (
        <section className="crawler-selector-panel">
          <div className="container">
            <h3 className="crawler-selector-title">Select Crawlers</h3>
            <div className="crawler-checkboxes">
              {CRAWLER_OPTIONS.map((crawler) => (
                <label key={crawler} className="crawler-checkbox-label">
                  <input
                    type="checkbox"
                    checked={selectedCrawlers.has(crawler)}
                    onChange={(e) => {
                      const newSelected = new Set(selectedCrawlers);
                      if (e.target.checked) {
                        newSelected.add(crawler);
                      } else {
                        newSelected.delete(crawler);
                      }
                      setSelectedCrawlers(newSelected);
                    }}
                  />
                  <span>{crawler}</span>
                </label>
              ))}
            </div>
          </div>
        </section>
      )}

      {crawlProgress && (
        <section className="crawl-progress-banner">
          {crawlProgress.status === "running" && (
            <div className="progress-container">
              <div className="spinner"></div>
              <div className="progress-info">
                <p className="progress-title">Crawling deals...</p>
                <p className="progress-details">
                  {Math.round(crawlProgress.elapsedTime / 1000)}s elapsed •
                  Found: {crawlProgress.totalDealsAdded} new •
                  Updated: {crawlProgress.totalDealsUpdated}
                </p>
              </div>
            </div>
          )}
          {crawlProgress.status === "completed" && (
            <div className="progress-container success">
              <div className="checkmark">✓</div>
              <div className="progress-info">
                <p className="progress-title">Crawling completed!</p>
                <p className="progress-details">
                  Total time: {Math.round(crawlProgress.elapsedTime / 1000)}s •
                  {crawlProgress.totalDealsAdded} new deals •
                  {crawlProgress.totalDealsUpdated} updated
                </p>
              </div>
            </div>
          )}
          {crawlProgress.status === "failed" && (
            <div className="progress-container error">
              <div className="error-icon">⚠</div>
              <div className="progress-info">
                <p className="progress-title">Crawling failed</p>
                <p className="progress-details">Please try again later</p>
              </div>
            </div>
          )}
        </section>
      )}

      <section className="container mt-12 mb-8">
        <div className="filter-bar">
          <div className="search-wrapper">
            <Search size={20} className="search-icon" />
            <input
              type="text"
              placeholder="Search by keyword (e.g., 'ai', 'discount', 'price')..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="clear-button"
                title="Clear search"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="filter-wrapper">
            <Filter size={20} className="filter-icon" />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="filter-select"
            >
              <option value="All">All Sources</option>
              <option value="AppSumo">AppSumo</option>
              <option value="DealNews">DealNews</option>
              <option value="YesStyle">YesStyle</option>
              <option value="Pitchground">Pitchground</option>
              <option value="StackSocial">StackSocial</option>
            </select>
          </div>
        </div>
      </section>

      <section className="container">
        {isLoading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading deals...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <p>Error: {(error as Error).message}</p>
          </div>
        ) : deals?.length === 0 ? (
          <div className="empty-state">
            <p>No deals found. Try syncing or changing filters.</p>
          </div>
        ) : (
          <div className="deal-grid">
            {deals?.map((deal: any) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        )}
      </section>

      <style jsx>{`
        .header {
          padding: 32px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(20px);
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .crawl-progress-banner {
          background: rgba(0, 0, 0, 0.8);
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding: 16px 0;
          position: sticky;
          top: 80px;
          z-index: 99;
        }

        .progress-container {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 0 24px;
        }

        .progress-container.success {
          background: rgba(34, 197, 94, 0.1);
          border-bottom: 1px solid rgba(34, 197, 94, 0.3);
        }

        .progress-container.error {
          background: rgba(239, 68, 68, 0.1);
          border-bottom: 1px solid rgba(239, 68, 68, 0.3);
        }

        .spinner {
          width: 24px;
          height: 24px;
          border: 3px solid rgba(255, 255, 255, 0.2);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .checkmark {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #22c55e;
          font-size: 18px;
          font-weight: bold;
        }

        .error-icon {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ef4444;
          font-size: 18px;
          font-weight: bold;
        }

        .progress-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .progress-title {
          font-size: 0.95rem;
          font-weight: 600;
          color: white;
          margin: 0;
        }

        .progress-details {
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin: 0;
        }
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .controls {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .logo-text {
          font-size: 1.5rem;
          letter-spacing: -0.02em;
        }
        .logo-text span {
          color: var(--accent);
        }
        .logo-sub {
          font-size: 0.75rem;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.1em;
          margin-top: 2px;
        }
        .sync-button {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          padding: 10px 20px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .sync-button:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.2);
          border-color: rgba(255, 255, 255, 0.3);
        }
        .sync-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .sync-button.loading svg {
          animation: spin 2s linear infinite;
        }

        .crawler-selector-toggle {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          padding: 10px 16px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .crawler-selector-toggle:hover {
          background: rgba(255, 255, 255, 0.2);
          border-color: rgba(255, 255, 255, 0.3);
        }

        .crawler-selector-panel {
          background: rgba(0, 0, 0, 0.6);
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding: 16px 0;
          position: sticky;
          top: 80px;
          z-index: 98;
        }

        .crawler-selector-title {
          font-size: 0.95rem;
          font-weight: 600;
          color: white;
          margin: 0 0 12px 0;
        }

        .crawler-checkboxes {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .crawler-checkbox-label {
          display: flex;
          align-items: center;
          gap: 8px;
          color: white;
          cursor: pointer;
          user-select: none;
          font-size: 0.95rem;
          padding: 8px 12px;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .crawler-checkbox-label:hover {
          background: rgba(255, 255, 255, 0.05);
        }

        .crawler-checkbox-label input[type="checkbox"] {
          width: 18px;
          height: 18px;
          cursor: pointer;
          accent-color: var(--accent);
        }

        .crawler-checkbox-label span {
          white-space: nowrap;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .filter-bar {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }
        .search-wrapper, .filter-wrapper {
          position: relative;
          flex: 1;
          min-width: 250px;
        }
        .search-icon, .filter-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-secondary);
          pointer-events: none;
        }
        .search-input, .filter-select {
          width: 100%;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          padding: 14px 14px 14px 48px;
          border-radius: 16px;
          font-size: 1rem;
          transition: all 0.2s;
          appearance: none;
        }
        .search-input {
          padding-right: 48px;
        }
        .search-input:focus, .filter-select:focus {
          outline: none;
          background: rgba(255, 255, 255, 0.1);
          border-color: var(--accent);
          box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.1);
        }
        .filter-select {
          cursor: pointer;
        }
        .clear-button {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: all 0.2s;
          z-index: 10;
        }
        .clear-button:hover {
          color: white;
          background: rgba(255, 255, 255, 0.1);
        }
        .clear-button:active {
          background: rgba(255, 255, 255, 0.15);
        }

        .deal-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 24px;
        }

        .loading-state, .empty-state, .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 100px 0;
          color: var(--text-secondary);
        }
        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid rgba(255, 255, 255, 0.1);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 16px;
        }
        .error-state {
          color: var(--danger);
        }

        .mt-12 { margin-top: 48px; }
        .mb-8 { margin-bottom: 32px; }
      `}</style>
    </main>
  );
}
