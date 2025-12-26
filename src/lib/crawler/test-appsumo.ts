import { chromium } from "playwright";

async function testAppSumo() {
  console.log("Starting test...");
  const browser = await chromium.launch({ headless: false }); // Show browser for debugging
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log("Navigating to AppSumo...");
    await page.goto("https://appsumo.com/collections/ending-soon/", {
      waitUntil: "domcontentloaded", // Faster than networkidle
    });

    console.log("Page loaded. Checking for __NEXT_DATA__...");
    const data = await page.evaluate(() => {
      const nextData = (window as any).__NEXT_DATA__;
      return {
        hasData: !!nextData,
        props: nextData?.props?.pageProps ? Object.keys(nextData.props.pageProps) : null,
        products: nextData?.props?.pageProps?.products?.length || 0,
        // Sometimes it's in initialProps or similar
        all: nextData ? JSON.stringify(nextData).substring(0, 1000) : "null"
      };
    });

    console.log("Evaluation result:", data);

    if (data.products === 0) {
      console.log("No products found in state. Checking DOM...");
      const domDeals = await page.evaluate(() => {
        // AppSumo uses specific classes for their product cards
        const cards = document.querySelectorAll('div[data-testid="product-card"], a[href*="/products/"]');
        return cards.length;
      });
      console.log(`Found ${domDeals} elements in DOM that look like deals.`);
    }

  } catch (error) {
    console.error("Test error:", error);
  } finally {
    // Keep browser open for a bit to see
    await new Promise(r => setTimeout(r, 10000));
    await browser.close();
  }
}

testAppSumo();
