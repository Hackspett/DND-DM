import { useCallback, useEffect, useRef, useState } from "react";
import AppButton from "./shared/app-button.component";
import WorkspaceShell from "./features/workspace/workspace-shell.component";
import {
  buildAppPath,
  parseAppRoute,
} from "./app-routing.utils";
import type {
  CampaignSection,
  CompendiumSection,
} from "./app-routing.utils";
import { createBattleActions } from "./features/battle/battle.actions";
import { createCampaignActions } from "./features/campaigns/campaigns.actions";
import { createCompendiumActions } from "./features/compendium/compendium.actions";
import { formatDiceExpression } from "./shared/dice.utils";
import { formatCreatureActionEntries } from "./shared/creature-actions.utils";
import { createEmptyResourceNotes } from "./shared/resource-notes.utils";
import { markdownToPlainText } from "./shared/markdown.utils";
import { loadWorkspace, saveWorkspace } from "./workspace-storage.service";
import type {
  ActiveBattle,
  CompendiumAction,
  AppPage,
  Campaign,
  CompendiumCategory,
  CompendiumEntry,
  CompendiumRule,
  CurrentBattle,
  GearEntry,
  LocationNode,
  Monster,
  Npc,
  Player,
  PreparedBattle,
  ResourceLink,
  ResourceNavigation,
  ResourceNotes,
  ResourceOption,
  ResourcePreview,
  ResourceType,
} from "./workspace.types";
import WizardMark from "./shared/wizard-mark.component";

function getLocationPath(campaign: Campaign, location: LocationNode): string {
  const parts = [location.name];
  let parentId = location.parentId;
  while (parentId) {
    const parent = campaign.locations.find((item) => item.id === parentId);
    if (!parent) break;
    parts.unshift(parent.name);
    parentId = parent.parentId;
  }
  return parts.join(" / ");
}

function createResourcePreview(
  notes: ResourceNotes,
  subtitle: string,
  details: string[] = [],
  profileImageId: string | null = null,
): ResourcePreview {
  return {
    subtitle,
    details,
    description: markdownToPlainText(notes.text),
    imageId: profileImageId ?? notes.images[0]?.id ?? null,
  };
}

function App() {
  const [initialRoute] = useState(() => parseAppRoute(window.location.pathname));
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [monsters, setMonsters] = useState<Monster[]>([]);
  const [items, setItems] = useState<CompendiumEntry[]>([]);
  const [gear, setGear] = useState<GearEntry[]>([]);
  const [effects, setEffects] = useState<CompendiumEntry[]>([]);
  const [actions, setActions] = useState<CompendiumAction[]>([]);
  const [rules, setRules] = useState<CompendiumRule[]>([]);
  const [currentBattle, setCurrentBattle] = useState<CurrentBattle | null>(null);
  const [selectedCampaignId, setSelectedCampaignId] = useState(initialRoute.campaignId);
  const [selectedActiveBattleId, setSelectedActiveBattleId] = useState(initialRoute.activeBattleId);
  const [activePage, setActivePage] = useState<AppPage>(initialRoute.page);
  const [campaignSection, setCampaignSection] = useState<CampaignSection>(
    initialRoute.campaignSection,
  );
  const [compendiumSection, setCompendiumSection] = useState<CompendiumSection>(
    initialRoute.compendiumSection,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const [resourceNavigation, setResourceNavigation] = useState<ResourceNavigation | null>(null);
  const hasSyncedUrl = useRef(false);
  const isHandlingPopState = useRef(false);
  const campaignActions = createCampaignActions({
    campaigns,
    currentBattle,
    selectedCampaignId,
    setCampaigns,
    setCurrentBattle,
    setSelectedCampaignId,
    setSelectedActiveBattleId,
  });
  const compendiumActions = createCompendiumActions({
    setMonsters,
    setItems,
    setGear,
    setEffects,
    setActions,
    setRules,
  });
  const battleActions = createBattleActions({
    campaigns,
    selectedCampaignId,
    selectedActiveBattleId,
    setCampaigns,
    setSelectedCampaignId,
    setSelectedActiveBattleId,
    setCurrentBattle,
    setActivePage,
  });

  const saveCurrentBattle = useCallback(
    (battle: CurrentBattle | null) => setCurrentBattle(battle),
    [],
  );

  const resources: ResourceOption[] = [
    ...campaigns.map((campaign) => ({
      type: "campaign" as const,
      id: campaign.id,
      campaignId: campaign.id,
      label: campaign.name,
      context: campaign.name,
      preview: createResourcePreview(campaign.notes, "Campaign"),
    })),
    ...campaigns.flatMap((campaign) => [
      ...campaign.players.map((player) => ({
        type: "player" as const,
        id: player.id,
        campaignId: campaign.id,
        label: player.name,
        context: `${campaign.name} / ${player.name}`,
        preview: createResourcePreview(
          player.notes,
          `Player · ${campaign.name}`,
          [],
          player.profileImageId,
        ),
      })),
      ...campaign.npcs.map((npc) => ({
        type: "npc" as const,
        id: npc.id,
        campaignId: campaign.id,
        label: npc.name,
        context: `${campaign.name} / ${npc.name}`,
        preview: createResourcePreview(
          npc.notes,
          npc.stats
            ? `${npc.stats.creatureType} · AC ${npc.stats.armorClass} · ${npc.stats.hitPoints} HP`
            : `NPC · ${campaign.name}`,
          npc.stats && npc.stats.skills ? [`Skills: ${npc.stats.skills}`] : [],
          npc.profileImageId,
        ),
      })),
      ...campaign.locations.map((location) => ({
        type: "location" as const,
        id: location.id,
        campaignId: campaign.id,
        label: location.name,
        context: `${campaign.name} / ${getLocationPath(campaign, location)}${location.kind === "folder" ? " (folder)" : ""}`,
        preview: createResourcePreview(
          location.notes,
          location.kind === "folder" ? "Location folder" : "Location",
        ),
      })),
      ...campaign.preparedBattles.map((battle) => ({
        type: "battle" as const,
        id: battle.id,
        campaignId: campaign.id,
        label: battle.name,
        context: `${campaign.name} / ${battle.name}`,
        preview: createResourcePreview(
          battle.notes,
          "Saved battle",
          [
            `${battle.playerIds.length} ${battle.playerIds.length === 1 ? "player" : "players"}`,
            `${battle.enemies.reduce((count, enemy) => count + enemy.count, 0)} enemies`,
          ],
        ),
      })),
    ]),
    ...monsters.map((monster) => ({
      type: "monster" as const,
      id: monster.id,
      campaignId: null,
      label: monster.name,
      context: monster.name,
      preview: createResourcePreview(
        monster.notes,
        `${monster.size} ${monster.creatureType} · CR ${monster.challengeRating || "—"}`,
        [
          `AC ${monster.armorClass}`,
          `${monster.hitPoints} HP`,
          monster.speed > 0 ? `Speed ${monster.speed} ft.` : "",
        ].filter(Boolean),
        monster.profileImageId,
      ),
    })),
    ...items.map((item) => ({
      type: "item" as const,
      id: item.id,
      campaignId: null,
      label: item.name,
      context: item.name,
      preview: createResourcePreview(item.notes, "Item"),
    })),
    ...gear.map((entry) => ({
      type: "gear" as const,
      id: entry.id,
      campaignId: null,
      label: entry.name,
      context: entry.name,
      preview: createResourcePreview(
        entry.notes,
        entry.kind === "weapon" ? "Weapon" : "Armor",
        [
          ...(entry.cost ? [`Cost ${entry.cost}`] : []),
          ...(entry.kind === "weapon"
            ? [
                ...(entry.damage || entry.damageType
                  ? [
                      `Damage${entry.damage ? ` ${formatDiceExpression(entry.damage)}` : ""}${entry.damageType ? ` ${entry.damageType}` : ""}`,
                    ]
                  : []),
                ...(entry.range
                  ? [`Range ${entry.range.normal}/${entry.range.long} ft`]
                  : []),
              ]
            : [`AC ${entry.armorClass}`]),
        ],
      ),
    })),
    ...effects.map((effect) => ({
      type: "effect" as const,
      id: effect.id,
      campaignId: null,
      label: effect.name,
      context: effect.name,
      preview: createResourcePreview(effect.notes, "Effect"),
    })),
    ...actions.map((action) => ({
      type: "action" as const,
      id: action.id,
      campaignId: null,
      label: action.name,
      context: action.sourceMonsterName
        ? `${action.sourceMonsterName} / ${action.name}`
        : `Action: ${action.name}`,
      preview: {
        subtitle: action.sourceMonsterName
          ? `Action · ${action.sourceMonsterName}`
          : "Action",
        details: action.kind === "attack"
          ? [formatCreatureActionEntries([action])]
          : [],
        description: action.kind === "free"
          ? markdownToPlainText(action.description)
          : "",
        imageId: null,
      },
    })),
      ...rules.map((rule) => ({
        type: "rule" as const,
        id: rule.id,
        campaignId: null,
        label: rule.name,
        context: `Rule: ${rule.name}`,
        preview: {
          subtitle: "Rule",
          details: [],
          description: markdownToPlainText(rule.content),
          imageId: null,
        },
      })),
  ];

  const reloadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const workspace = await loadWorkspace();
      setCampaigns(workspace.campaigns);
      setMonsters(workspace.monsters);
      setItems(workspace.items);
      setGear(workspace.gear);
      setEffects(workspace.effects);
      setActions(workspace.actions ?? []);
      setRules(workspace.rules ?? []);
      const currentBattleDraft = workspace.currentBattle?.setup
        ? workspace.currentBattle
        : null;
      setCurrentBattle(currentBattleDraft);
      const firstActiveBattle = workspace.campaigns
        .flatMap((campaign) =>
          campaign.activeBattles.map((battle) => ({
            campaignId: campaign.id,
            battle,
          })),
        )[0];
      const requestedRoute = parseAppRoute(window.location.pathname);
      const requestedCampaign = workspace.campaigns.find(
        (campaign) => campaign.id === requestedRoute.campaignId,
      );
      const requestedBattle = requestedCampaign?.activeBattles.find(
        (battle) => battle.id === requestedRoute.activeBattleId,
      );
      setSelectedActiveBattleId(firstActiveBattle?.battle.id ?? "");
      setSelectedCampaignId(
        requestedCampaign?.id ??
          currentBattleDraft?.campaignId ??
          firstActiveBattle?.campaignId ??
          workspace.campaigns[0]?.id ??
          "",
      );
      if (requestedRoute.page === "Current Battle" && requestedBattle) {
        setSelectedActiveBattleId(requestedBattle.id);
      } else if (requestedRoute.page === "Current Battle") {
        setActivePage("Battles");
      }
      setHasLoaded(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown API error";
      console.error("Could not load the workspace from the local database.", error);
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadWorkspace();
  }, [reloadWorkspace]);

  useEffect(() => {
    function handlePopState() {
      isHandlingPopState.current = true;
      const route = parseAppRoute(window.location.pathname);
      setActivePage(route.page);
      setSelectedCampaignId(route.campaignId);
      setSelectedActiveBattleId(route.activeBattleId);
      setCampaignSection(route.campaignSection);
      setCompendiumSection(route.compendiumSection);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const path = buildAppPath({
      page: activePage,
      campaignId: selectedCampaignId,
      campaignSection,
      compendiumSection,
      activeBattleId: selectedActiveBattleId,
    });
    if (path !== window.location.pathname) {
      if (!hasSyncedUrl.current || isHandlingPopState.current) {
        window.history.replaceState(null, "", path);
      } else {
        window.history.pushState(null, "", path);
      }
    }
    hasSyncedUrl.current = true;
    isHandlingPopState.current = false;
  }, [
    activePage,
    campaignSection,
    compendiumSection,
    selectedActiveBattleId,
    selectedCampaignId,
  ]);

  useEffect(() => {
    if (!hasLoaded) return;
    if (!campaigns.some((campaign) => campaign.id === selectedCampaignId)) {
      setSelectedCampaignId(campaigns[0]?.id ?? "");
    }
  }, [campaigns, hasLoaded, selectedCampaignId]);

  useEffect(() => {
    if (!hasLoaded) return;
    let active = true;
    setIsSaving(true);
    void saveWorkspace({ campaigns, monsters, items, gear, effects, actions, rules, currentBattle })
      .then(() => {
        if (active) setSaveError("");
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Unknown API error";
        console.error("Could not save the workspace to the local database.", error);
        if (active) setSaveError(message);
      })
      .finally(() => {
        if (active) setIsSaving(false);
      });
    return () => {
      active = false;
    };
  }, [actions, campaigns, currentBattle, effects, gear, hasLoaded, items, monsters, rules, saveAttempt]);

  function openResource(resource: ResourceLink) {
    const pageForType: Record<ResourceType, AppPage> = {
      campaign: "Campaigns",
      player: "Campaigns",
      npc: "Campaigns",
      location: "Campaigns",
      battle: "Battles",
      monster: "Compendium",
      item: "Compendium",
      gear: "Compendium",
      effect: "Compendium",
      action: "Compendium",
      rule: "Compendium",
    };
    if (resource.campaignId) {
      setSelectedCampaignId(resource.campaignId);
    }
    if (resource.type === "campaign") setCampaignSection("players");
    if (resource.type === "player") setCampaignSection("players");
    if (resource.type === "npc") setCampaignSection("npcs");
    if (resource.type === "location") setCampaignSection("locations");
    if (resource.type === "monster") setCompendiumSection("monsters");
    if (resource.type === "item") setCompendiumSection("items");
    if (resource.type === "gear") setCompendiumSection("gear");
    if (resource.type === "effect") setCompendiumSection("effects");
    if (resource.type === "action") setCompendiumSection("actions");
    if (resource.type === "rule") setCompendiumSection("rules");
    setResourceNavigation({
      resource,
      requestId: crypto.randomUUID(),
    });
    setActivePage(pageForType[resource.type]);
  }

  function finishResourceNavigation(requestId: string) {
    setResourceNavigation((current) =>
      current?.requestId === requestId ? null : current,
    );
  }

  if (!hasLoaded) {
    return (
      <DatabaseStatus
        isLoading={isLoading}
        error={loadError}
        onRetry={() => void reloadWorkspace()}
      />
    );
  }

  return (
    <WorkspaceShell
      campaigns={campaigns}
      monsters={monsters}
      items={items}
      gear={gear}
      effects={effects}
      actions={actions}
      rules={rules}
      currentBattle={currentBattle}
      saveCurrentBattle={saveCurrentBattle}
      selectedCampaignId={selectedCampaignId}
      selectedActiveBattleId={selectedActiveBattleId}
      activePage={activePage}
      setActivePage={setActivePage}
      setSelectedCampaignId={setSelectedCampaignId}
      setSelectedActiveBattleId={setSelectedActiveBattleId}
      campaignSection={campaignSection}
      setCampaignSection={setCampaignSection}
      compendiumSection={compendiumSection}
      setCompendiumSection={setCompendiumSection}
      resources={resources}
      resourceNavigation={resourceNavigation}
      isSaving={isSaving}
      saveError={saveError}
      setSaveAttempt={setSaveAttempt}
      openResource={openResource}
      finishResourceNavigation={finishResourceNavigation}
      campaignActions={campaignActions}
      compendiumActions={compendiumActions}
      battleActions={battleActions}
    />
  );
}

function DatabaseStatus({
  isLoading,
  error,
  onRetry,
}: {
  isLoading: boolean;
  error: string;
  onRetry: () => void;
}) {
  return (
    <main className="database-status">
      <WizardMark />
      <h1>Dungeon Manager</h1>
      {isLoading ? (
        <p>Connecting to your local SQLite database…</p>
      ) : (
        <>
          <p>Could not connect to the local database.</p>
          <small>{error}</small>
          <p className="database-status-hint">Start the app with <code>npm run dev</code>, then try again.</p>
          <AppButton className="primary-button" type="button" onClick={onRetry}>Retry connection</AppButton>
        </>
      )}
    </main>
  );
}

export default App;
