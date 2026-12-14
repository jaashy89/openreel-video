import { useCallback } from "react";

type EventProperties = Record<string, string | number | boolean | null>;

/**
 * ClipCut fork: analytics removed by policy — no telemetry of any kind is
 * collected or transmitted. This hook is kept as a permanent no-op so the
 * (upstream) call sites compile unchanged and nothing phones home.
 * The analytics client dependency is deliberately absent from package.json.
 */
export function useAnalytics() {
  const track = useCallback((_event: string, _properties?: EventProperties) => {
    /* no-op: ClipCut collects nothing */
  }, []);

  const identify = useCallback((_userId: string, _properties?: EventProperties) => {
    /* no-op: ClipCut collects nothing */
  }, []);

  return { track, identify, isEnabled: false };
}

export const AnalyticsEvents = {
  PROJECT_CREATED: "project_created",
  PROJECT_OPENED: "project_opened",
  PROJECT_EXPORTED: "project_exported",
  CLIP_ADDED: "clip_added",
  TEXT_ADDED: "text_added",
  EFFECT_APPLIED: "effect_applied",
  PARTICLE_EFFECT_ADDED: "particle_effect_added",
  TEMPLATE_USED: "template_used",
} as const;
