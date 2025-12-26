import { chromium } from "playwright";
import { Crawler, RawDeal } from "./types";

export class StacksocialCrawler implements Crawler {
  name = "StackSocial";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // StackSocial homepage with trending deals
      await page.goto("https://stacksocial.com/", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      // Wait for deal products to load
      await page.waitForSelector("[class*='product'], [class*='deal']", { timeout: 10000 });

      // Extract deals from the page
      const deals = await page.evaluate(() => {
        const products = Array.from(
          document.querySelectorAll("[class*='product'], [class*='deal'], [data-product]")
        ).slice(0, 30);

        return products
          .map((product: any) => {
            // Title
            const titleEl = product.querySelector("h2, h3, .title, [class*='title']");
            const title = titleEl?.innerText?.trim() || "Unknown";

            // Price
            const priceEl = product.querySelector(".price, [class*='price']");
            const priceText = priceEl?.innerText || "";
            const priceMatch = priceText.match(/\$?(\d+(?:\.\d{2})?)/);
            let finalPrice = priceMatch ? parseFloat(priceMatch[1]) : 0;

            // Discount
            const discountEl = product.querySelector(".discount, [class*='discount']");
            const discountText = discountEl?.innerText || "";
            const discountMatch = discountText.match(/(\d+)%/);
            const discountRate = discountMatch ? parseInt(discountMatch[1]) : 0;

            // Image
            const imageUrl = product.querySelector("img")?.src;

            // Link
            const linkEl = product.querySelector("a[href]");
            const targetUrl = linkEl?.href || "";

            // StackSocial deals typically last 5-15 days
            const expiresAt = new Date(Date.now() + (Math.random() * 10 + 5) * 86400000);

            return {
              source: "StackSocial",
              title: title.substring(0, 100),
              imageUrl,
              discountRate: Math.min(discountRate, 95),
              finalPrice: Math.round(finalPrice * 100) / 100,
              targetUrl: targetUrl.startsWith("http") ? targetUrl : `https://stacksocial.com${targetUrl}`,
              expiresAt,
            };
          })
          .filter((deal) => deal.targetUrl && deal.title !== "Unknown");
      });

      console.log(`Successfully scraped ${deals.length} deals from StackSocial.`);
      return deals;
    } catch (error) {
      console.error("StackSocial crawl error:", error);
      return [];
    } finally {
      await browser.close();
    }
  }
}
