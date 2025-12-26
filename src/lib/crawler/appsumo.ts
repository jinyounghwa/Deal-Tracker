import { chromium, Route } from "playwright";
import { Crawler, RawDeal } from "./types";

export class AppSumoCrawlers implements Crawler {
  name = "AppSumo";
  private browser: any = null;

  async crawl(): Promise<RawDeal[]> {
    this.browser = await chromium.launch({
      headless: true,
      args: [
        "--disable-extensions",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--single-process=false",
        "--no-first-run",
        "--no-default-browser-check",
      ],
    });
    const context = await this.browser.newContext({
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();

    try {
      // Disable unnecessary resources for faster loading
      await page.route("**/*.{png,jpg,jpeg,gif,svg,webp,woff,woff2}", (route: Route) =>
        route.abort()
      );
      await page.route("**/*.css", (route: Route) => route.abort());

      // Use domcontentloaded for fastest loading
      await page.goto("https://appsumo.com/collections/ending-soon/", {
        waitUntil: "domcontentloaded",
        timeout: 30000, // Reduced from 60s
      });

      // Wait for product cards with shorter timeout
      await page.waitForSelector('a[href*="/products/"]', { timeout: 5000 });

      // Extract deals with product URLs
      const productUrls = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('.grid > div')).filter(el =>
          el.querySelector('a[href*="/products/"]')
        );

        return cards.map((card: any) => {
          const title = card.querySelector('h1, h2, h3, h4, .font-bold')?.innerText ||
                        card.querySelector('a[href*="/products/"]')?.innerText || "Unknown";

          const priceText = card.innerText.match(/\$\d+/g);
          const finalPrice = priceText ? parseFloat(priceText[0].replace('$', '')) : 0;

          const discountMatch = card.innerText.match(/-(\d+)%/);
          const discountRate = discountMatch ? parseFloat(discountMatch[1]) : 0;

          const imageUrl = card.querySelector('img')?.src;
          const targetUrl = card.querySelector('a[href*="/products/"]')?.href;

          // For expiration, extract "ends in X hours/days" text
          const badgeText = card.innerText.match(/ends in (.*)/i)?.[0] || "";
          let expiresAt = new Date(Date.now() + 86400000 * 3); // Default 3 days

          if (badgeText.includes('hour')) {
            const hours = parseInt(badgeText.match(/\d+/)?.[0] || "0");
            expiresAt = new Date(Date.now() + hours * 3600000);
          } else if (badgeText.includes('day')) {
            const days = parseInt(badgeText.match(/\d+/)?.[0] || "0");
            expiresAt = new Date(Date.now() + days * 86400000);
          }

          return {
            source: "AppSumo",
            title: title.trim(),
            imageUrl,
            discountRate,
            finalPrice,
            targetUrl,
            expiresAt,
          };
        });
      });

      console.log(`Successfully scraped ${productUrls.length} deals from AppSumo.`);
      return productUrls;
    } catch (error) {
      console.error("AppSumo crawl error:", error);
      return [];
    } finally {
      await this.browser.close();
    }
  }
}
