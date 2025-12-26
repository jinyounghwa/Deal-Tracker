import { chromium } from "playwright";
import { Crawler, RawDeal } from "./types";

export class YesStyleCrawler implements Crawler {
  name = "YesStyle";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // YesStyle sale/new arrivals page
      await page.goto("https://www.yesstyle.com/en/sale/", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      // Wait for product items to load
      await page.waitForSelector(".product-item, .prd-item, [data-product]", { timeout: 10000 });

      // Extract deals from the page
      const deals = await page.evaluate(() => {
        // Try multiple selectors for product containers
        let products = Array.from(
          document.querySelectorAll(".product-item, .prd-item, [data-product-id]")
        );

        // If no products found with primary selector, try alternative
        if (products.length === 0) {
          products = Array.from(document.querySelectorAll("div[class*='product']")).slice(0, 50);
        }

        return products.map((product: any) => {
          // Title
          const titleEl = product.querySelector("h2, h3, .title, .product-name, [data-product-name]");
          const title = titleEl?.innerText?.trim() || "Unknown Product";

          // Look for discount badge
          const discountEl = product.querySelector(".discount, .badge-discount, [class*='discount']");
          const discountText = discountEl?.innerText || "";
          const discountMatch = discountText.match(/(\d+)%/);
          const discountRate = discountMatch ? parseInt(discountMatch[1]) : 0;

          // Price - look for current price
          const priceEl = product.querySelector(".price, .current-price, .product-price, [class*='price']");
          const priceText = priceEl?.innerText || "";
          // Extract currency and number (handles $, ₩, etc.)
          const priceMatch = priceText.match(/[\$₩]?\s*(\d+(?:\.\d{2})?)/);
          let finalPrice = priceMatch ? parseFloat(priceMatch[1]) : 0;

          // Convert KRW to USD if needed (rough estimate: 1 USD ≈ 1200 KRW)
          if (priceText.includes("₩")) {
            finalPrice = finalPrice / 1200;
          }

          // Image
          const imageUrl = product.querySelector("img")?.src;

          // Product link
          const linkEl = product.querySelector("a[href]");
          const targetUrl = linkEl?.href || "";

          // YesStyle sales typically last 7-14 days
          const expiresAt = new Date(Date.now() + (Math.random() * 7 + 7) * 86400000);

          return {
            source: "YesStyle",
            title: title.substring(0, 100), // Limit title length
            imageUrl,
            discountRate: Math.min(discountRate, 95), // Cap at 95%
            finalPrice: Math.round(finalPrice * 100) / 100,
            targetUrl: targetUrl.startsWith("http") ? targetUrl : `https://www.yesstyle.com${targetUrl}`,
            expiresAt,
          };
        }).filter(deal => deal.targetUrl && deal.title !== "Unknown Product");
      });

      console.log(`Successfully scraped ${deals.length} deals from YesStyle.`);
      return deals;
    } catch (error) {
      console.error("YesStyle crawl error:", error);
      return [];
    } finally {
      await browser.close();
    }
  }
}
