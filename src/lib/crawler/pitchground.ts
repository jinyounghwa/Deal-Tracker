import { chromium } from "playwright";
import { Crawler, RawDeal } from "./types";

export class PitchgroundCrawler implements Crawler {
  name = "Pitchground";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // Pitchground deals page
      await page.goto("https://pitchground.com/deals", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      // Wait for deal elements to load
      await page.waitForSelector("[class*='deal'], [class*='product']", { timeout: 10000 });

      // Extract deals from the page
      const deals = await page.evaluate(() => {
        const dealElements = Array.from(
          document.querySelectorAll("[class*='deal'], [class*='product'], [data-product]")
        ).slice(0, 30);

        return dealElements
          .map((element: any) => {
            // Title
            const titleEl = element.querySelector("h2, h3, .title, [class*='title']");
            const title = titleEl?.innerText?.trim() || "Unknown Product";

            // Price and discount
            const priceEl = element.querySelector(".price, [class*='price']");
            const priceText = priceEl?.innerText || "";
            const priceMatch = priceText.match(/\$?(\d+(?:\.\d{2})?)/);
            const finalPrice = priceMatch ? parseFloat(priceMatch[1]) : 0;

            // Discount badge
            const discountEl = element.querySelector(".discount, [class*='discount']");
            const discountText = discountEl?.innerText || "";
            const discountMatch = discountText.match(/(\d+)%/);
            const discountRate = discountMatch ? parseInt(discountMatch[1]) : 0;

            // Image
            const imageUrl = element.querySelector("img")?.src;

            // Link
            const linkEl = element.querySelector("a[href]");
            const targetUrl = linkEl?.href || "";

            // Pitchground deals typically last 7-10 days
            const expiresAt = new Date(Date.now() + (Math.random() * 3 + 7) * 86400000);

            return {
              source: "Pitchground",
              title: title.substring(0, 100),
              imageUrl,
              discountRate: Math.min(discountRate, 95),
              finalPrice: Math.round(finalPrice * 100) / 100,
              targetUrl: targetUrl.startsWith("http") ? targetUrl : `https://pitchground.com${targetUrl}`,
              expiresAt,
            };
          })
          .filter((deal) => deal.targetUrl && deal.title !== "Unknown Product");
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
