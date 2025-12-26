import { getDealRepository } from "../db";
import { AppSumoCrawlers } from "./appsumo";
import { DealNewsCrawler } from "./dealnews";
import { YesStyleCrawler } from "./yesstyle";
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

export const runCrawlers = async () => {
  const crawlers: Crawler[] = [
    new AppSumoCrawlers(),
    new DealNewsCrawler(),
    new YesStyleCrawler(),
  ];

  const dealRepo = await getDealRepository();
  let totalDealsAdded = 0;
  let totalDealsUpdated = 0;

  for (const crawler of crawlers) {
    console.log(`\n[${crawler.name}] Starting crawl...`);

    const rawDeals = await withRetry(
      () => crawler.crawl(),
      crawler.name,
      RETRY_CONFIG.maxRetries
    );

    if (!rawDeals || rawDeals.length === 0) {
      console.warn(`[${crawler.name}] No deals found or crawl failed`);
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
      `[${crawler.name}] Completed: +${addedCount} new, ~${updatedCount} updated`
    );
    totalDealsAdded += addedCount;
    totalDealsUpdated += updatedCount;
  }

  console.log(
    `\n[Summary] Total: +${totalDealsAdded} new deals, ~${totalDealsUpdated} updated`
  );
  return { added: totalDealsAdded, updated: totalDealsUpdated };
};
