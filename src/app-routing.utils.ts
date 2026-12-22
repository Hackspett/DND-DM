import type { AppPage } from "./workspace.types";

export type CampaignSection = "players" | "npcs" | "locations" | "notes";
export type CompendiumSection = "monsters" | "items" | "gear" | "effects" | "actions" | "rules";

export interface AppRoute {
  page: AppPage;
  campaignId: string;
  campaignSection: CampaignSection;
  compendiumSection: CompendiumSection;
  activeBattleId: string;
}

const campaignSections: CampaignSection[] = [
  "players",
  "npcs",
  "locations",
  "notes",
];
const compendiumSections: CompendiumSection[] = [
  "monsters",
  "items",
  "gear",
  "effects",
  "actions",
  "rules",
];

export function parseAppRoute(pathname: string): AppRoute {
  const segments = pathname.split("/").filter(Boolean).map(decodeSegment);
  const [root, first, second, third] = segments;
  const route: AppRoute = {
    page: "Overview",
    campaignId: "",
    campaignSection: "players",
    compendiumSection: "monsters",
    activeBattleId: "",
  };

  if (root === "campaigns") {
    route.page = "Campaigns";
    route.campaignId = first ?? "";
    if (campaignSections.includes(second as CampaignSection)) {
      route.campaignSection = second as CampaignSection;
    }
    return route;
  }

  if (root === "compendium") {
    route.page = "Compendium";
    if (compendiumSections.includes(first as CompendiumSection)) {
      route.compendiumSection = first as CompendiumSection;
    }
    return route;
  }

  if (root === "battles") {
    if (first === "current") {
      route.page = "Current Battle";
      route.campaignId = second ?? "";
      route.activeBattleId = third ?? "";
      return route;
    }
    route.page = "Battles";
    route.campaignId = first ?? "";
    return route;
  }

  if (root === "overview" || root === undefined) return route;
  return route;
}

export function buildAppPath(route: AppRoute): string {
  if (route.page === "Campaigns") {
    return route.campaignId
      ? `/campaigns/${encodeSegment(route.campaignId)}/${route.campaignSection}`
      : "/campaigns";
  }
  if (route.page === "Compendium") {
    return `/compendium/${route.compendiumSection}`;
  }
  if (route.page === "Battles") {
    return route.campaignId
      ? `/battles/${encodeSegment(route.campaignId)}`
      : "/battles";
  }
  if (route.page === "Current Battle") {
    return route.campaignId && route.activeBattleId
      ? `/battles/current/${encodeSegment(route.campaignId)}/${encodeSegment(route.activeBattleId)}`
      : "/battles/current";
  }
  return "/overview";
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function encodeSegment(segment: string): string {
  return encodeURIComponent(segment);
}
