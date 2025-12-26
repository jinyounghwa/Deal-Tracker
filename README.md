# 🏷️ Deal-Tracker

**Deal-Tracker** is a powerful, automated discount monitoring tool that aggregates software and product deals from multiple global sources. Built with **Next.js**, **Playwright**, and **TypeORM**, it provides a centralized dashboard to track ending-soon deals, discounts, and exclusive offers.

---

## ✨ Key Features

- **🌐 Multi-Source Aggregation**: Automatically tracks deals from popular platforms:
  - **AppSumo**: Software lifetime deals and ending-soon offers.
  - **DealNews**: Daily consumer product deals and discounts.
  - **PitchGround**: SaaS deals and early-bird offers.
  - **StackSocial**: Tech products and software bundles.
  - **YesStyle**: Beauty and fashion deals.
- **🕷️ Smart Web Crawling**: Uses **Playwright** for robust and efficient data extraction from dynamic websites.
- **💾 Persistent Data**: High-performance storage using **SQLite** with **TypeORM** for data integrity and complex queries.
- **🔍 Advanced Filtering**: Real-time search and source-based filtering to find the exact deals you're looking for.
- **⚡ Real-time Sync**: On-demand crawling with live progress updates on the dashboard.
- **🌓 Modern UI/UX**: Clean, responsive, and dark-themed interface built with `styled-jsx` and Lucide icons.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Database**: [SQLite](https://www.sqlite.org/) with [TypeORM](https://typeorm.io/)
- **Crawling**: [Playwright](https://playwright.dev/)
- **State Management**: [TanStack React Query](https://tanstack.com/query/latest)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Styling**: Vanilla CSS & [styled-jsx](https://github.com/vercel/styled-jsx)

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/jinyounghwa/Deal-Tracker.git
   cd Deal-Tracker
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Install Playwright browsers**:
   ```bash
   npx playwright install chromium
   ```

4. **Set up the database**:
   The database will be automatically initialized as `database.sqlite` in the root directory upon the first run.

### Running the Application

```bash
# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to start tracking deals.

### Running Tests

This project uses Playwright for End-to-End (E2E) testing.

```bash
# Run all tests
npx playwright test

# Run tests in UI mode
npx playwright test --ui
```

---

## 📁 Project Structure

```text
src/
├── app/              # Next.js App Router (Pages & API)
│   ├── api/          # Backend API endpoints (crawl, deals)
│   └── globals.css   # Global styles
├── components/       # Reusable UI components (DealCard, etc.)
└── lib/
    ├── crawler/      # Scraping logic for each source
    │   ├── manager.ts # Crawler coordinator
    │   └── types.ts   # Shared crawler interfaces
    └── db/           # Database configuration and entities
        ├── entities/  # TypeORM entities (Deal.ts)
        └── data-source.ts
tests/                # Playwright E2E tests
```

---

## 📡 API Endpoints

- `GET /api/deals`: Fetch stored deals with optional `search` and `source` filters.
- `POST /api/crawl`: Trigger a crawl for specific or all sources.

---

## 📝 License

This project is licensed under the MIT License.
