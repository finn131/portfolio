// Homepage content that depends on personal information (PRD 25.1 and 25.4). None of it
// is verified yet, so every field stays `draft` and the sections that read it are omitted
// from the page and from navigation. Values are empty on purpose: a placeholder string
// would become published content.

import type { L10n, Verified } from "@/types/content";

export type TimelineEntry = {
  period: string;
  title: string;
  detail: string;
};

export const heroIntroduction: Verified<string> = { status: "draft", value: "" };

export const aboutNarrative: L10n<string> = {
  en: { status: "draft", value: "" },
  id: { status: "draft", value: "" },
};

export const skills: Verified<string[]> = { status: "draft", value: [] };

export const timeline: Verified<TimelineEntry[]> = { status: "draft", value: [] };
