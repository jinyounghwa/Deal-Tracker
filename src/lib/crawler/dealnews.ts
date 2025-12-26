import { chromium } from "playwright";
import { Crawler, RawDeal } from "./types";

export class DealNewsCrawler implements Crawler {
  name = "DealNews";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // DealNews homepage with latest deals
      await page.goto("https://www.dealnews.com/", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      // Wait for deal articles to load
      await page.waitForSelector("article", { timeout: 10000 });

      // Extract deals from the page
      const deals = await page.evaluate(() => {
        const articles = Array.from(document.querySelectorAll("article"));

        return articles.map((article: any) => {
          // DealNews structure: article with heading, description, and metadata
          const titleEl = article.querySelector("h2, h3, .entry-title");
          const title = titleEl?.innerText?.trim() || "Unknown";

          // Look for deal details
          const text = article.innerText || "";

          // Try to extract discount rate (e.g., "-30%", "save $50")
          const discountMatch = text.match(/-(\d+)%|save\s*\$?(\d+)/i);
          const discountRate = discountMatch ? parseInt(discountMatch[1] || "0") : 0;

          // Try to extract price
          const priceMatch = text.match(/\$?(\d+(?:\.\d{2})?)/);
          const finalPrice = priceMatch ? parseFloat(priceMatch[1]) : 0;

          // Look for image
          const imageUrl = article.querySelector("img")?.src;

          // Get article link as target URL
          const link = article.querySelector("a[href]");
          const targetUrl = link?.href || "";

          // DealNews doesn't always show expiration - estimate 3-7 days
          const expiresAt = new Date(Date.now() + (Math.random() * 4 + 3) * 86400000);

          return {
            source: "DealNews",
            title,
            imageUrl,
            discountRate,
            finalPrice,
            targetUrl,
            expiresAt,
          };
        }).filter(deal => deal.targetUrl && deal.title !== "Unknown");
      });

      console.log(`Successfully scraped ${deals.length} deals from DealNews.`);
      return deals;
    } catch (error) {
      console.error("DealNews crawl error:", error);
      return [];
    } finally {
      await browser.close();
    }
  }
}
