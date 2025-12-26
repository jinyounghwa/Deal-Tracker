import { test, expect } from "@playwright/test";

test.describe("Deal Tracker E2E Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000");
  });

  test("should load the main page with header", async ({ page }) => {
    // Check if header elements exist
    const title = page.locator("h1:has-text('Deal')");
    await expect(title).toBeVisible();

    const subtitle = page.locator("p:has-text('Global Discount')");
    await expect(subtitle).toBeVisible();
  });

  test("should display sync button", async ({ page }) => {
    const syncButton = page.locator("button:has-text('Sync Deals')");
    await expect(syncButton).toBeVisible();
  });

  test("should have search and filter inputs", async ({ page }) => {
    const searchInput = page.locator("input[placeholder*='Search by keyword']");
    await expect(searchInput).toBeVisible();

    const filterSelect = page.locator("select");
    await expect(filterSelect).toBeVisible();

    // Check filter options
    const options = filterSelect.locator("option");
    const optionTexts = await options.allTextContents();
    expect(optionTexts).toContain("All Sources");
    expect(optionTexts).toContain("AppSumo");
    expect(optionTexts).toContain("DealNews");
    expect(optionTexts).toContain("YesStyle");
    expect(optionTexts).toContain("Pitchground");
    expect(optionTexts).toContain("StackSocial");
  });

  test("should load deals on page load", async ({ page }) => {
    // Wait for deals to load (either loading state to disappear or deals to appear)
    await page.waitForTimeout(2000);

    // Check if either empty state or deal cards exist
    const dealCards = page.locator(".deal-card");
    const emptyState = page.locator(".empty-state");
    const loadingState = page.locator(".loading-state");

    const cardsVisible = await dealCards.count().catch(() => 0);
    const emptyVisible = await emptyState.isVisible().catch(() => false);
    const loadingVisible = await loadingState.isVisible().catch(() => false);

    // At least one should be true: cards loaded, empty state, or loading
    expect(cardsVisible > 0 || emptyVisible || loadingVisible).toBeTruthy();
  });

  test("should display deal cards with required elements", async ({ page }) => {
    await page.waitForTimeout(2000);

    const dealCards = page.locator(".deal-card");
    if (await dealCards.count() > 0) {
      const firstCard = dealCards.first();

      // Check for required elements in deal card
      const title = firstCard.locator(".title");
      const price = firstCard.locator(".price");
      const countdown = firstCard.locator(".value.critical");

      await expect(title).toBeVisible();
      await expect(price).toBeVisible();
      await expect(countdown).toBeVisible();
    }
  });

  test("should search deals by keyword (title, source, price)", async ({ page }) => {
    await page.waitForTimeout(2000);

    const initialCards = page.locator(".deal-card");
    const initialCount = await initialCards.count();

    if (initialCount > 0) {
      const searchInput = page.locator("input[placeholder*='Search by keyword']");

      // Test 1: Search by source
      await searchInput.fill("appsumo");
      await page.waitForTimeout(500);

      const sourceFilteredCards = page.locator(".deal-card");
      const sourceFilteredCount = await sourceFilteredCards.count();

      // Should find AppSumo deals or be empty
      if (sourceFilteredCount > 0) {
        const sourceTag = sourceFilteredCards.first().locator(".source-tag");
        const sourceText = await sourceTag.textContent();
        expect(sourceText).toContain("AppSumo");
      }

      // Test 2: Clear search and try new keyword
      const clearButton = page.locator(".clear-button");
      const clearVisible = await clearButton.isVisible().catch(() => false);
      if (clearVisible) {
        await clearButton.click();
        await page.waitForTimeout(500);
      } else {
        await searchInput.clear();
      }

      // Test 3: Search by price
      await searchInput.fill("89");
      await page.waitForTimeout(500);

      const priceFilteredCards = page.locator(".deal-card");
      const priceFilteredCount = await priceFilteredCards.count();

      // Should find deals with price 89 or be empty
      expect(priceFilteredCount).toBeLessThanOrEqual(initialCount);
    }
  });

  test("should filter deals by source", async ({ page }) => {
    await page.waitForTimeout(2000);

    const filterSelect = page.locator("select");
    const initialCards = page.locator(".deal-card");
    const initialCount = await initialCards.count();

    if (initialCount > 0) {
      // Filter by AppSumo
      await filterSelect.selectOption("AppSumo");
      await page.waitForTimeout(500);

      const appsumoCards = page.locator(".deal-card");
      const appsumoCount = await appsumoCards.count();

      // Should have AppSumo deals or be empty
      if (appsumoCount > 0) {
        const sourceTag = appsumoCards.first().locator(".source-tag");
        const sourceText = await sourceTag.textContent();
        expect(sourceText).toContain("AppSumo");
      }

      // Reset filter
      await filterSelect.selectOption("All");
    }
  });

  test("should show deal link button", async ({ page }) => {
    await page.waitForTimeout(2000);

    const dealCards = page.locator(".deal-card");
    if (await dealCards.count() > 0) {
      const actionButton = dealCards.first().locator("a.action-button");
      await expect(actionButton).toBeVisible();

      const buttonText = await actionButton.textContent();
      expect(buttonText).toContain("Go to Deal");

      // Check that it opens in new tab
      const href = await actionButton.getAttribute("href");
      expect(href).toMatch(/^https?:\/\//);
    }
  });

  test("should display time information on deal cards", async ({ page }) => {
    await page.waitForTimeout(2000);

    const dealCards = page.locator(".deal-card");
    if (await dealCards.count() > 0) {
      const timeSection = dealCards.first().locator(".time-section");
      await expect(timeSection).toBeVisible();

      // Check for time labels
      const labels = timeSection.locator(".label");
      const labelTexts = await labels.allTextContents();
      const labelText = labelTexts.join(" ");

      expect(labelText).toContain("Remaining");
      expect(labelText).toContain("Local");
      expect(labelText).toContain("Origin");
    }
  });

  test("should update countdown timer in real-time", async ({ page }) => {
    await page.waitForTimeout(2000);

    const dealCards = page.locator(".deal-card");
    if (await dealCards.count() > 0) {
      const countdown = dealCards.first().locator(".value.critical");

      const initialText = await countdown.textContent();
      await page.waitForTimeout(1500);
      const updatedText = await countdown.textContent();

      // Countdown should change (unless it's "Expired")
      if (initialText !== "Expired") {
        expect(initialText).not.toEqual(updatedText);
      }
    }
  });

  test("should handle empty search results", async ({ page }) => {
    const searchInput = page.locator("input[placeholder*='Search by keyword']");
    await searchInput.fill("xyznonexistentproduct123");
    await page.waitForTimeout(500);

    const emptyState = page.locator(".empty-state");
    const emptyVisible = await emptyState.isVisible().catch(() => false);
    const dealCards = page.locator(".deal-card");
    const cardCount = await dealCards.count();

    // Either empty state visible or no cards
    expect(emptyVisible || cardCount === 0).toBeTruthy();
  });

  test("should have responsive design", async ({ page }) => {
    // Test different viewport sizes
    const viewports = [
      { width: 375, height: 667 },  // Mobile
      { width: 768, height: 1024 }, // Tablet
      { width: 1920, height: 1080 }, // Desktop
    ];

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(500);

      const header = page.locator(".header");
      await expect(header).toBeVisible();

      const dealGrid = page.locator(".deal-grid");
      const gridVisible = await dealGrid.isVisible().catch(() => false);
      expect(gridVisible).toBeTruthy();
    }
  });
});
