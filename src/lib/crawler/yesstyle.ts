import { chromium, Route } from "playwright";
import { Crawler, RawDeal } from "./types";

export class YesStyleCrawler implements Crawler {
  name = "YesStyle";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({
      headless: true,
      args: ["--disable-extensions", "--disable-dev-shm-usage", "--disable-gpu"],
    });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();

    try {
      // YesStyle sale page
      await page.goto("https://www.yesstyle.com/en/sale/", {
        waitUntil: "domcontentloaded",
        timeout: 40000,
      });

      // Wait for content to load
      await page.waitForTimeout(2000);

      // Extract deals from the page
      const deals = await page.evaluate(() => {
        const deals: any[] = [];

        // Look for product containers - they typically have price and image
        const allElements = Array.from(document.querySelectorAll("div, li, article, section"));

        allElements.forEach((el: any) => {
          const text = el.innerText || "";
          const link = el.querySelector("a[href*='/product'], a[href*='/products'], a[href]");

          // Check if element has product-like structure
          if (link && (text.includes("$") || text.includes("₩")) && text.length > 10 && text.length < 2000) {
            const titleEl = el.querySelector("h1, h2, h3, h4, a");
            const title = (titleEl?.innerText || text.substring(0, 100)).trim();

            if (title.length > 5 && !title.toLowerCase().includes("show more")) {
              const priceMatch = text.match(/[\$₩]\s*(\d+(?:\.\d{2})?)/);
              const discountMatch = text.match(/(\d+)%\s*(?:off|discount|sale)/i);

              let finalPrice = priceMatch ? parseFloat(priceMatch[1]) : 0;

              // Convert KRW to USD if needed (rough estimate: 1 USD ≈ 1200 KRW)
              if (text.includes("₩") && finalPrice > 100) {
                finalPrice = finalPrice / 1200;
              }

              const deal = {
                source: "YesStyle",
                title: title.substring(0, 100),
                imageUrl: el.querySelector("img")?.src || "",
                discountRate: discountMatch ? Math.min(parseInt(discountMatch[1]), 95) : 0,
                finalPrice: Math.round(finalPrice * 100) / 100,
                targetUrl: link.href,
                expiresAt: new Date(Date.now() + (Math.random() * 7 + 7) * 86400000),
              };

              // Avoid duplicates and invalid entries
              if (deal.targetUrl && !deals.some((d: any) => d.targetUrl === deal.targetUrl)) {
                deals.push(deal);
              }
            }
          }
        });

        return deals.slice(0, 30);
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
