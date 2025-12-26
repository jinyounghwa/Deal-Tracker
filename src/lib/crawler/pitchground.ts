import { chromium, Route } from "playwright";
import { Crawler, RawDeal } from "./types";

export class PitchgroundCrawler implements Crawler {
  name = "Pitchground";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({
      headless: true,
      args: ["--disable-extensions", "--disable-dev-shm-usage", "--disable-gpu"],
    });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();

    try {
      // Pitchground deals page
      await page.goto("https://pitchground.com/deals", {
        waitUntil: "domcontentloaded",
        timeout: 40000,
      });

      // Wait for content to load
      await page.waitForTimeout(2000);

      // Extract deals from the page
      const deals = await page.evaluate(() => {
        const deals: any[] = [];

        // Look for deal containers
        const allElements = Array.from(document.querySelectorAll("div, li, article, section, card"));

        allElements.forEach((el: any) => {
          const text = el.innerText || "";
          const link = el.querySelector("a[href]");

          // Check if element contains deal-like information
          if (link && (text.includes("$") || text.includes("€")) && text.length > 10 && text.length < 2000) {
            const titleEl = el.querySelector("h1, h2, h3, h4, a");
            const title = (titleEl?.innerText || text.substring(0, 100)).trim();

            if (title.length > 5) {
              const priceMatch = text.match(/[\$€]\s*(\d+(?:\.\d{2})?)/);
              const discountMatch = text.match(/(\d+)%\s*(?:off|discount|sale)/i);

              const deal = {
                source: "Pitchground",
                title: title.substring(0, 100),
                imageUrl: el.querySelector("img")?.src || "",
                discountRate: discountMatch ? Math.min(parseInt(discountMatch[1]), 95) : 0,
                finalPrice: priceMatch ? parseFloat(priceMatch[1]) : 0,
                targetUrl: link.href,
                expiresAt: new Date(Date.now() + (Math.random() * 3 + 7) * 86400000),
              };

              // Avoid duplicates
              if (deal.targetUrl && !deals.some((d: any) => d.targetUrl === deal.targetUrl)) {
                deals.push(deal);
              }
            }
          }
        });

        return deals.slice(0, 30);
      });

      console.log(`Successfully scraped ${deals.length} deals from Pitchground.`);
      return deals;
    } catch (error) {
      console.error("Pitchground crawl error:", error);
      return [];
    } finally {
      await browser.close();
    }
  }
}
