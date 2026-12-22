import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { DatabaseSync } from "node:sqlite";

const dataDirectory = mkdtempSync(join(tmpdir(), "hearthside-active-battles-"));
process.env.DND_DM_DATA_DIR = dataDirectory;

const legacyDatabase = new DatabaseSync(join(dataDirectory, "hearthside.sqlite"));
legacyDatabase.exec(`
  CREATE TABLE campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE active_battles (
    battle_id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    battle_json TEXT NOT NULL
  );
  INSERT INTO campaigns (id, name) VALUES ('campaign-1', 'Existing campaign');
  INSERT INTO active_battles (battle_id, campaign_id, battle_json)
    VALUES (
      'battle-1',
      'campaign-1',
      '{"id":"battle-1","name":"First battle","round":1,"currentParticipantId":null,"participants":[]}'
    );
`);
legacyDatabase.close();

const database = await import("../server/database.service.ts");

after(() => {
  database.closeDatabase();
  rmSync(dataDirectory, { recursive: true, force: true });
});

test("migrates active battle primary key before saving multiple battles per campaign", () => {
  const workspace = database.readWorkspace();
  const campaign = workspace.campaigns[0];
  campaign.activeBattles.push({
    ...campaign.activeBattles[0],
    id: "battle-2",
    name: "Second battle",
  });

  assert.doesNotThrow(() => database.saveWorkspace(workspace));
  assert.deepEqual(
    database.readWorkspace().campaigns[0].activeBattles.map((battle) => battle.id),
    ["battle-1", "battle-2"],
  );
});
