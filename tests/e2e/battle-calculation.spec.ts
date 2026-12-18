import { test, expect, Page } from "@playwright/test";

// Selectors from common_selectors.resource
const selectors = {
    attackersBattleground: "[data-testid='attackers-battleground']",
    defendersBattleground: "[data-testid='defenders-battleground']",
    attackersSelectionGoNext: "[data-testid='attackers-selection-next']",
    attackersSelectionGoPrevious:
        "[data-testid='attackers-selection-previous']",
    attackersSelection: "[data-testid='attackers-selection']",
    defendersSelection: "[data-testid='defenders-selection']",
    changeOrderCheckbox: "[data-testid='change-order-checkbox']",
    removeFirstAttacker: "[data-testid='attackers-0-delete']",
    firstAttackerMoveDown: "[data-testid='attackers-0-decrease']",
    secondAttackerSplsh: "[data-testid='attackers-1-splsh']",
};

// Helper functions
async function addAttacker(page: Page, unitType: string) {
    await page.click(`[data-testid="attacker-${unitType}"]`);
}

async function addDefender(page: Page, unitType: string) {
    await page.click(`[data-testid="defender-${unitType}"]`);
}

async function expectDefenderHealth(page: Page, expected: number, index = 0) {
    await expect(
        page.locator(`[data-testid="defenders-${index}-health-after"]`)
    ).toHaveText(String(expected));
}

async function expectAttackerHealth(page: Page, expected: number, index = 0) {
    await expect(
        page.locator(`[data-testid="attackers-${index}-health-after"]`)
    ).toHaveText(String(expected));
}

async function goToNextAttackersPage(page: Page) {
    await page.click(selectors.attackersSelectionGoNext);
    await page
        .locator(selectors.attackersSelection)
        .waitFor({ state: "visible" });
}

async function goToPreviousAttackersPage(page: Page) {
    await page.click(selectors.attackersSelectionGoPrevious);
    await page
        .locator(selectors.attackersSelection)
        .waitFor({ state: "visible" });
}

async function changeAttackerHealth(page: Page, index: number, health: number) {
    const selector = `[id="Attackers${index}HitpointField"]`;
    await page.fill(selector, String(health));
    await page.press(selector, "Enter");
    await page
        .locator(selectors.attackersBattleground)
        .waitFor({ state: "visible" });
}

async function changeDefenderHealth(page: Page, index: number, health: number) {
    const selector = `[id="Defenders${index}HitpointField"]`;
    await page.fill(selector, String(health));
    await page.press(selector, "Enter");
    await page
        .locator(selectors.defendersBattleground)
        .waitFor({ state: "visible" });
}

async function setGameVersion(page: Page, version: string) {
    await page.click('[id="version-select"]');
    await page.click(`[data-value="${version}"]`);
    await page
        .locator(selectors.defendersSelection)
        .waitFor({ state: "visible" });
}

async function toggleDefenderDefence(page: Page) {
    await page
        .locator(selectors.defendersBattleground)
        .first()
        .locator('text="def"')
        .click();
    await page
        .locator(selectors.defendersBattleground)
        .waitFor({ state: "visible" });
}

async function toggleDefenderPoison(page: Page) {
    await page
        .locator(selectors.defendersBattleground)
        .first()
        .locator('text="pois"')
        .click();
    await page
        .locator(selectors.defendersBattleground)
        .waitFor({ state: "visible" });
}

async function toggleDefenderVeteran(page: Page) {
    await page
        .locator(selectors.defendersBattleground)
        .first()
        .locator('text="vet"')
        .click();
    await page
        .locator(selectors.defendersBattleground)
        .waitFor({ state: "visible" });
}

async function toggleAttackerExplode(page: Page) {
    await page
        .locator(selectors.attackersBattleground)
        .first()
        .locator('text="xpld"')
        .click();
    await page
        .locator(selectors.attackersBattleground)
        .waitFor({ state: "visible" });
}

async function toggleAttackerSplash(page: Page) {
    // The splsh button is rendered (display:none) on every attacker card, so
    // scope to the visible one belonging to the splash-capable attacker.
    await page
        .locator(selectors.attackersBattleground)
        .locator('button:visible', { hasText: "splsh" })
        .first()
        .click();
    await page
        .locator(selectors.attackersBattleground)
        .waitFor({ state: "visible" });
}

test.describe("Battle Calculation", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
        await page.waitForSelector("body", { state: "visible" });
    });

    test("should display attackers selection", async ({ page }) => {
        await addAttacker(page, "warrior");
        await expect(
            page.locator(selectors.attackersBattleground)
        ).toBeVisible();
    });

    test("should display defenders selection", async ({ page }) => {
        await addDefender(page, "warrior");
        await expect(
            page.locator(selectors.defendersBattleground)
        ).toBeVisible();
    });

    test("should calculate damage between units", async ({ page }) => {
        await addAttacker(page, "warrior");
        await addDefender(page, "warrior");
        await expectDefenderHealth(page, 5);
    });

    test("should calculate damage between multiple units", async ({ page }) => {
        await addAttacker(page, "warrior");
        await addAttacker(page, "archer");
        await addDefender(page, "warrior");
        await expectDefenderHealth(page, -1);
    });

    test("should calculate damage between multiple units with poison", async ({
        page,
    }) => {
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "phychi");
        await addAttacker(page, "phychi");
        await goToPreviousAttackersPage(page);
        await goToPreviousAttackersPage(page);
        await goToPreviousAttackersPage(page);
        await addAttacker(page, "warrior");
        await addDefender(page, "giant");
        await expectDefenderHealth(page, 34);
    });

    test("should calculate damage between units with no full health", async ({
        page,
    }) => {
        await addAttacker(page, "warrior");
        await addDefender(page, "warrior");
        await changeAttackerHealth(page, 0, 7);
        await changeDefenderHealth(page, 0, 6);
        await expectAttackerHealth(page, 3);
        await expectDefenderHealth(page, 1);
    });

    test("should calculate damage between units when changing order", async ({
        page,
    }) => {
        await addAttacker(page, "warrior");
        await addAttacker(page, "catapult");
        await addDefender(page, "giant");
        await page.click(selectors.changeOrderCheckbox);
        await page
            .locator(selectors.attackersSelection)
            .waitFor({ state: "visible" });
        await page.click(selectors.firstAttackerMoveDown);
        await page
            .locator(selectors.attackersBattleground)
            .waitFor({ state: "visible" });
        await expectDefenderHealth(page, 27);
    });

    test("should calculate damage between units when removing units", async ({
        page,
    }) => {
        await addAttacker(page, "warrior");
        await addAttacker(page, "swordsman");
        await addDefender(page, "giant");
        await page.click(selectors.removeFirstAttacker);
        await page
            .locator(selectors.attackersBattleground)
            .waitFor({ state: "visible" });
        await expectDefenderHealth(page, 34);
    });

    test("should calculate damage with splash to halves", async ({ page }) => {
        await setGameVersion(page, "115");
        await addAttacker(page, "defender");
        await goToNextAttackersPage(page);
        await addAttacker(page, "bomber");
        await addDefender(page, "knight");
        await page.locator(selectors.secondAttackerSplsh).click();
        await page
            .locator(selectors.attackersBattleground)
            .waitFor({ state: "visible" });
        await expectDefenderHealth(page, 2.5);
    });

    test("v115 (HALF splash): doomux explode on knight hp8 → 1.5", async ({
        page,
    }) => {
        await setGameVersion(page, "115");
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "doomux");
        await addDefender(page, "knight");
        await changeDefenderHealth(page, 0, 8);
        await toggleAttackerExplode(page);
        await expectDefenderHealth(page, 1.5);
    });

    test("v116 (FLOOR splash): doomux explode on knight hp8 → 2", async ({
        page,
    }) => {
        await setGameVersion(page, "116");
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "doomux");
        await addDefender(page, "knight");
        await changeDefenderHealth(page, 0, 8);
        await toggleAttackerExplode(page);
        await expectDefenderHealth(page, 2);
    });

    // Exida's poison-only splash deals no damage but still poisons the
    // defender, which halves its defence for follow-up attackers. Exida +
    // Warrior vs a full-health Warrior: without splash Exida hits for 8 and
    // poisons (defender at 2), then the Warrior hits the poisoned defender for
    // 8 → -6. With splash toggled, Exida deals 0 but still poisons, so the
    // Warrior only takes the defender to 4.
    test("v116: exida poison-only splash leaves defender alive (4 vs -6)", async ({
        page,
    }) => {
        await setGameVersion(page, "116");
        // Exida lives on attacker page 5; add it first so it poisons first.
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "exida");
        // Next from the last page wraps back to page 1 (Warrior).
        await goToNextAttackersPage(page);
        await addAttacker(page, "warrior");
        await addDefender(page, "warrior");
        await expectDefenderHealth(page, -6);
        await toggleAttackerSplash(page);
        await expectDefenderHealth(page, 4);
    });

    test("should calculate damage with correct rounding", async ({ page }) => {
        await addDefender(page, "swordsman");
        await toggleDefenderVeteran(page);
        await changeDefenderHealth(page, 0, 16);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "hexapod");
        await expectDefenderHealth(page, 8);
    });

    test("should calculate damage with DEF and POIS in version 115", async ({
        page,
    }) => {
        await setGameVersion(page, "115");
        await addAttacker(page, "warrior");
        await addDefender(page, "warrior");
        await toggleDefenderDefence(page);
        await expectDefenderHealth(page, 6);
        await toggleDefenderPoison(page);
        await expectDefenderHealth(page, 5);
        await toggleDefenderDefence(page);
        await expectDefenderHealth(page, 4);
    });

    test("v116: doomux vs giant hp31 with DEF and POIS → 21 / 13", async ({
        page,
    }) => {
        await setGameVersion(page, "116");
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "doomux");
        await addDefender(page, "giant");
        await changeDefenderHealth(page, 0, 31);
        await toggleDefenderDefence(page);
        await toggleDefenderPoison(page);
        await expectDefenderHealth(page, 21);
        await expectAttackerHealth(page, 13);
    });

    test("should calculate damage with DEF and POIS in version 108", async ({
        page,
    }) => {
        await setGameVersion(page, "108");
        await addAttacker(page, "warrior");
        await addDefender(page, "warrior");
        await toggleDefenderDefence(page);
        await expectDefenderHealth(page, 6);
        await toggleDefenderPoison(page);
        await expectDefenderHealth(page, 5);
        await toggleDefenderDefence(page);
        await expectDefenderHealth(page, 6);
    });

    // Units with the "onlyExplode" skill (Boomchi/Segment/InsectEgg) always
    // explode and are consumed on attack, so an attacking unit ends at 0 HP
    // when its blast lands — but a unit that never gets to attack (because the
    // defender is already dead) keeps its full health.
    test("onlyExplode attacker is consumed when the defender survives", async ({
        page,
    }) => {
        // Boomchi splashes a full-health warrior for 4 and is consumed itself.
        await setGameVersion(page, "116");
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "boomchi");
        await addDefender(page, "warrior");
        await expectDefenderHealth(page, 6);
        await expectAttackerHealth(page, 0);
    });

    test("onlyExplode attackers stop once the defender dies", async ({
        page,
    }) => {
        // The first three Boomchi explode and kill the warrior; the fourth
        // never attacks, so it survives at full health while the rest are 0.
        await setGameVersion(page, "116");
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await goToNextAttackersPage(page);
        await addAttacker(page, "boomchi");
        await addAttacker(page, "boomchi");
        await addAttacker(page, "boomchi");
        await addAttacker(page, "boomchi");
        await addDefender(page, "warrior");
        await expectDefenderHealth(page, -5);
        await expectAttackerHealth(page, 0, 0);
        await expectAttackerHealth(page, 0, 1);
        await expectAttackerHealth(page, 0, 2);
        await expectAttackerHealth(page, 10, 3);
    });

    // Infiltrate deals damage as a full-health attack-2 unit (like a Warrior)
    // regardless of the Cloak's own HP, and the Cloak is consumed.
    test("infiltrating Cloak hits like a full-health warrior", async ({
        page,
    }) => {
        await setGameVersion(page, "116");
        await goToNextAttackersPage(page);
        await addAttacker(page, "cloak");
        await addDefender(page, "warrior");
        await expectDefenderHealth(page, 5);
        await expectAttackerHealth(page, 0);
        await changeAttackerHealth(page, 0, 1);
        await expectDefenderHealth(page, 5);
        await expectAttackerHealth(page, 0);
    });

    test("infiltrating Dinghy hits like a full-health warrior", async ({
        page,
    }) => {
        await setGameVersion(page, "116");
        await goToNextAttackersPage(page);
        await addAttacker(page, "dinghy");
        await addDefender(page, "warrior");
        await changeAttackerHealth(page, 0, 1);
        await expectDefenderHealth(page, 5);
        await expectAttackerHealth(page, 0);
    });
});
