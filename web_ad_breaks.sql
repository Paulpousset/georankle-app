-- H5 Games Ads kill-switch (2026-12-14). AdSense accepted playgeog.com for
-- "Annonces pour jeux H5" (Ad Placement API) on 14/12/2026 — a separate
-- approval from the site's display-ads review, which is still pending.
--
-- This flag gates the web ad BREAKS only (interstitial between games / when
-- leaving a game, rewarded video for coins), on top of the existing
-- 'interstitial_ads_v2' and 'rewarded_ads' flags and the same frequency gate
-- as mobile. The desktop side rails stay on 'web_ads'.
--
-- Created OFF. Activation, once the release is deployed on playgeog.com:
--   UPDATE public.feature_flags SET enabled = true WHERE key = 'web_ad_breaks';

INSERT INTO public.feature_flags (key, enabled) VALUES
  ('web_ad_breaks', false)
ON CONFLICT (key) DO NOTHING;
