/**
 * Server feature flags (public.feature_flags) — remote kill-switches read by
 * the client. Rows are written from the Supabase dashboard/SQL only; flipping
 * `enabled` is the whole activation procedure (no new build needed).
 *
 * Every gated RPC ALSO re-checks its flag server-side, so this client cache is
 * purely cosmetic (what UI to show) — never a security boundary.
 */
import { useEffect, useState } from 'react';

import { supabase } from './supabase';

/** Known flags (rows created by seasons_monetization.sql + web_ads.sql + visuals_3d.sql + story_map_3d.sql + languages_mode.sql, all OFF). */
export type FeatureFlag =
  | 'iap'
  | 'rewarded_ads'
  // v2 = time-gated interstitials with real ad units. The old
  // 'interstitial_ads' key must stay OFF: bundles that still read it fall back
  // to Google test ids.
  | 'interstitial_ads_v2'
  | 'banner_ads'
  | 'web_ads'
  // H5 Games Ads (Ad Placement API: interstitial + rewarded ad breaks) on web,
  // separate from 'web_ads' (desktop display rails) — the two are approved by
  // AdSense separately. See web_ad_breaks.sql.
  | 'web_ad_breaks'
  | 'avatar_3d'
  | 'globe_3d'
  | 'menu_globe_3d'
  | 'story_map_3d'
  // Hides the Langues mode everywhere in the UI.
  | 'languages_mode'
  // Disables only its audio variant, so bad TTS can be pulled without pulling
  // the whole mode. Deterministic draws (daily, league) are NEVER flag-gated:
  // a flag fails closed offline, which would desync them.
  | 'languages_audio'
  // "Continuer avec Apple / Google" buttons on the Auth screen (rows created
  // by social_login.sql, OFF until the Apple/Google consoles + Supabase
  // providers are configured — see guide-connexion-apple-google.md).
  | 'social_login_apple'
  | 'social_login_google';

const TTL_MS = 5 * 60 * 1000;

let cache: { at: number; flags: Record<string, boolean> } | null = null;

/** All flags, cached in memory for a few minutes. Fails closed (all false). */
export async function fetchFeatureFlags(): Promise<Record<string, boolean>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.flags;
  try {
    const { data, error } = await supabase.from('feature_flags').select('key, enabled');
    if (error) throw error;
    const flags = Object.fromEntries((data ?? []).map((r) => [r.key, r.enabled]));
    cache = { at: Date.now(), flags };
    return flags;
  } catch {
    return cache?.flags ?? {};
  }
}

/** Whether a single flag is on. Unknown/unreachable → false (fail closed). */
export async function isFeatureEnabled(flag: FeatureFlag): Promise<boolean> {
  const flags = await fetchFeatureFlags();
  return flags[flag] === true;
}

/** React hook over isFeatureEnabled — false until fetched (fail closed). */
export function useFeatureFlag(flag: FeatureFlag): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    isFeatureEnabled(flag)
      .then((v) => {
        if (alive) setOn(v);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [flag]);
  return on;
}

/** Test hook: drop the in-memory cache. */
export function __resetFeatureFlagCache(): void {
  cache = null;
}
