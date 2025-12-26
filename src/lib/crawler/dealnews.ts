import { chromium, Route } from "playwright";
import { Crawler, RawDeal } from "./types";

export class DealNewsCrawler implements Crawler {
  name = "DealNews";

  async crawl(): Promise<RawDeal[]> {
    const browser = await chromium.launch({
      headless: true,
      args: [
        "--disable-extensions",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();

    try {
      // DealNews homepage
      await page.goto("https://www.dealnews.com/", {
        waitUntil: "domcontentloaded",
        timeout: 40000,
      });

      // Wait a bit for dynamic content
      await page.waitForTimeout(2000);

      // Extract deals from the page - look for any container that might have deals
      const deals = await page.evaluate(() => {
        const deals: any[] = [];

        // Get all text elements and parse for deals
        const allDivs = Array.from(document.querySelectorAll("div, section, article, li"));

        // Simple heuristic: look for containers with both links and dollar signs
        allDivs.forEach((el: any) => {
          const text = el.innerText || "";
          const link = el.querySelector("a[href]");

          // Check if this element contains deal-like information
          if (text.includes("$") && link && text.length > 20 && text.length < 1000) {
            const titleEl = el.querySelector("h1, h2, h3, h4, a");
            const title = (titleEl?.innerText || text.substring(0, 100)).trim();

            if (title.length > 5) {
              const priceMatch = text.match(/\$(\d+(?:\.\d{2})?)/);
              const discountMatch = text.match(/(\d+)%\s*(?:off|discount|save)/i);

              const deal = {
                source: "DealNews",
                title: title.substring(0, 100),
                imageUrl: el.querySelector("img")?.src || "",
                discountRate: discountMatch ? Math.min(parseInt(discountMatch[1]), 95) : 0,
                finalPrice: priceMatch ? parseFloat(priceMatch[1]) : 0,
                targetUrl: link.href,
                expiresAt: new Date(Date.now() + (Math.random() * 4 + 3) * 86400000),
              };

              // Avoid duplicates
              if (!deals.some((d: any) => d.targetUrl === deal.targetUrl)) {
                deals.push(deal);
              }
            }
          }
        });

        return deals.slice(0, 30).filter((d: any) => d.targetUrl && d.title.length > 0);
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
