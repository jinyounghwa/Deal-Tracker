import { getDealRepository } from "../db";
import { AppSumoCrawlers } from "./appsumo";
import { DealNewsCrawler } from "./dealnews";
import { YesStyleCrawler } from "./yesstyle";
import { PitchgroundCrawler } from "./pitchground";
import { StacksocialCrawler } from "./stacksocial";
import { Crawler } from "./types";

// Retry configuration
const RETRY_CONFIG = {
  maxRetries: 3,
  delayMs: 5000,
};

// Retry wrapper function
async function withRetry<T>(
  fn: () => Promise<T>,
  name: string,
  retries = RETRY_CONFIG.maxRetries
): Promise<T | null> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isLastAttempt = i === retries - 1;
      if (isLastAttempt) {
        console.error(`[${name}] Failed after ${retries} attempts:`, err);
        return null;
      }
      const delay = RETRY_CONFIG.delayMs * (i + 1);
      console.warn(
        `[${name}] Attempt ${i + 1} failed, retrying in ${delay}ms...`,
        err instanceof Error ? err.message : String(err)
      );
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  return null;
}

export interface CrawlProgress {
  status: "running" | "completed" | "failed";
  currentCrawler?: string;
  totalCrawlers: number;
  completedCrawlers: number;
  elapsedTime: number; // in milliseconds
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

export const runCrawlers = async (progressCallback?: (progress: CrawlProgress) => void) => {
  const crawlers: Crawler[] = [
    new AppSumoCrawlers(),
    new DealNewsCrawler(),
    new YesStyleCrawler(),
    new PitchgroundCrawler(),
    new StacksocialCrawler(),
  ];

  const dealRepo = await getDealRepository();
  const startTime = Date.now();
  let totalDealsAdded = 0;
  let totalDealsUpdated = 0;
  const crawlerResults: CrawlProgress["crawlerResults"] = [];

  // Notify start
  if (progressCallback) {
    progressCallback({
      status: "running",
      totalCrawlers: crawlers.length,
      completedCrawlers: 0,
      elapsedTime: 0,
      totalDealsAdded: 0,
      totalDealsUpdated: 0,
    });
  }

  for (let i = 0; i < crawlers.length; i++) {
    const crawler = crawlers[i];
    const crawlerStartTime = Date.now();
    console.log(`\n[${crawler.name}] Starting crawl...`);

    const rawDeals = await withRetry(
      () => crawler.crawl(),
      crawler.name,
      RETRY_CONFIG.maxRetries
    );

    const crawlerDuration = Date.now() - crawlerStartTime;

    if (!rawDeals || rawDeals.length === 0) {
      console.warn(`[${crawler.name}] No deals found or crawl failed`);
      crawlerResults.push({
        name: crawler.name,
        status: "failed",
        dealsFound: 0,
        added: 0,
        updated: 0,
        duration: crawlerDuration,
      });

      // Update progress
      if (progressCallback) {
        progressCallback({
          status: "running",
          currentCrawler: crawler.name,
          totalCrawlers: crawlers.length,
          completedCrawlers: i + 1,
          elapsedTime: Date.now() - startTime,
          totalDealsAdded,
          totalDealsUpdated,
          crawlerResults,
        });
      }
      continue;
    }

    console.log(`[${crawler.name}] Found ${rawDeals.length} deals`);

    let addedCount = 0;
    let updatedCount = 0;

    for (const raw of rawDeals) {
      try {
        // Validate data
        if (!raw.targetUrl || !raw.title) {
          console.warn(`[${crawler.name}] Skipping invalid deal:`, raw);
          continue;
        }

        // Upsert logic: find by targetUrl
        let deal = await dealRepo.findOne({ where: { targetUrl: raw.targetUrl } });

        if (!deal) {
          // Create new deal
          deal = dealRepo.create({
            ...raw,
            source: crawler.name,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
          addedCount++;
        } else {
          // Update existing deal
          Object.assign(deal, raw);
          deal.source = crawler.name;
          deal.isActive = true;
          deal.updatedAt = new Date();
          updatedCount++;
        }

        await dealRepo.save(deal);
      } catch (err) {
        console.error(`[${crawler.name}] Error saving deal:`, err);
      }
    }

    console.log(
      `[${crawler.name}] Completed: +${addedCount} new, ~${updatedCount} updated (${crawlerDuration}ms)`
    );
    totalDealsAdded += addedCount;
    totalDealsUpdated += updatedCount;

    crawlerResults.push({
      name: crawler.name,
      status: "success",
      dealsFound: rawDeals.length,
      added: addedCount,
      updated: updatedCount,
      duration: crawlerDuration,
    });

    // Update progress
    if (progressCallback) {
      progressCallback({
        status: "running",
        currentCrawler: crawler.name,
        totalCrawlers: crawlers.length,
        completedCrawlers: i + 1,
        elapsedTime: Date.now() - startTime,
        totalDealsAdded,
        totalDealsUpdated,
        crawlerResults,
      });
    }
  }

  const totalTime = Date.now() - startTime;
  console.log(
    `\n[Summary] Total: +${totalDealsAdded} new deals, ~${totalDealsUpdated} updated (${totalTime}ms)`
  );

  // Notify completion
  if (progressCallback) {
    progressCallback({
      status: "completed",
      totalCrawlers: crawlers.length,
      completedCrawlers: crawlers.length,
      elapsedTime: totalTime,
      totalDealsAdded,
      totalDealsUpdated,
      crawlerResults,
    });
  }

  return { added: totalDealsAdded, updated: totalDealsUpdated, duration: totalTime };
};
