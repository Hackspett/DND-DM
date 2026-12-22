import assert from "node:assert/strict";
import test from "node:test";
import { buildAppPath, parseAppRoute } from "../src/app-routing.utils.ts";

test("uses a nested path for compendium categories", () => {
  for (const section of ["monsters", "items", "gear", "effects", "actions", "rules"]) {
    const route = parseAppRoute(`/compendium/${section}`);
    assert.equal(route.page, "Compendium");
    assert.equal(route.compendiumSection, section);
    assert.equal(buildAppPath(route), `/compendium/${section}`);
  }
});

test("preserves campaign sections and safely encodes resource ids", () => {
  const route = parseAppRoute("/campaigns/campaign%2Fone/locations");
  assert.equal(route.page, "Campaigns");
  assert.equal(route.campaignId, "campaign/one");
  assert.equal(buildAppPath(route), "/campaigns/campaign%2Fone/locations");
});

test("preserves the selected campaign and active battle in the route", () => {
  const route = parseAppRoute("/battles/current/campaign-id/battle-id");
  assert.equal(route.page, "Current Battle");
  assert.equal(route.campaignId, "campaign-id");
  assert.equal(route.activeBattleId, "battle-id");
  assert.equal(buildAppPath(route), "/battles/current/campaign-id/battle-id");
});

test("falls back to the workspace overview for unknown routes", () => {
  const route = parseAppRoute("/not-a-route");
  assert.equal(route.page, "Overview");
  assert.equal(buildAppPath(route), "/overview");
});
