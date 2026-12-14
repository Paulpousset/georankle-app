# Pubs sur le web — état et marche à suivre (mis à jour le 14/12/2026)

## Annonces pour jeux H5 — acceptées le 14/12/2026

AdSense a accepté playgeog.com pour les **« Annonces pour jeux H5 »** (Ad
Placement API : `adBreak` / `adConfig`). C'est une validation distincte de
l'examen du site pour les annonces display, toujours en attente. Les deux
surfaces ont donc maintenant chacune leur interrupteur :

| Flag | Ce qu'il allume | Quand l'activer |
| --- | --- | --- |
| `web_ad_breaks` | interstitiel entre deux parties (`type: 'next'`) ou en quittant une partie terminée (`'browse'`), vidéo récompensée pour des pièces (`'reward'`) | **maintenant**, après le déploiement |
| `web_ads` | les deux rails verticaux dans les gouttières du jeu (ordi ≥1340px) | après l'approbation du site |

Les pauses pub web suivent exactement les mêmes règles que sur mobile : flags
`interstitial_ads_v2` / `rewarded_ads` (déjà à `true`), une interstitielle au
plus toutes les 6 minutes, 10 par jour, aucune pendant les 3 premiers jours
d'un nouveau joueur **sur mobile seulement** (sur le web les pubs commencent
dès le premier jour, décision du 14/12 : joueurs plus éphémères), jamais pendant une partie (la partie suivante ne démarre
qu'à la fermeture de la pub). Côté Google, `data-ad-frequency-hint="60s"` sur
la balise de `/play` sert de plancher. Le son des pubs suit le réglage son du
jeu.

**Activation par Paul, une fois la version déployée sur playgeog.com** : lancer
`web_ad_breaks.sql` (crée le flag, éteint), puis
`UPDATE public.feature_flags SET enabled = true WHERE key = 'web_ad_breaks';`.
Retour arrière : la même requête avec `false`, effet immédiat, sans build.

## Où on en est

Le site a été **refusé par AdSense** le 16/08/2026, pour deux motifs :

1. « Annonces diffusées sur des pages ou écrans sans contenu d'éditeur »
2. « Contenu à faible valeur informative »

La cause était structurelle, et mesurable : le `vercel.json` réécrivait **toutes**
les URLs vers la coquille de la SPA. Un robot qui visitait `/play`, `/guides` ou
n'importe quelle URL inventée recevait un HTTP 200 contenant 51 caractères
(« You need to enable JavaScript to run this app. »). Le site n'avait donc,
vu de l'extérieur, qu'**une seule page de contenu** — la landing, purement
promotionnelle — et une infinité de pages vides. S'ajoutait le fait que toute la
landing était en `opacity:0` tant que JavaScript n'avait pas tourné.

## Ce qui a été corrigé (16/08/2026)

**Contenu éditorial** — six guides rédigés, environ 7 000 mots au total, plus les
pages institutionnelles :

- `/guides/` — le hub
- `/guides/combien-de-pays-dans-le-monde/`
- `/guides/drapeaux-du-monde/`
- `/guides/capitales-du-monde/`
- `/guides/frontieres-terrestres/`
- `/guides/memoriser-les-drapeaux/`
- `/guides/reviser-la-geographie/`
- `/a-propos/` (éditeur, sources des données, financement) et `/contact/`

Ce sont des pages HTML statiques dans `public/`, servies telles quelles : aucune
dépendance à JavaScript, lisibles par n'importe quel robot. Style partagé dans
`public/guides.css`.

**Routage** — `vercel.json` ne réécrit plus que `/play` et `/daily` vers
`app.html`. Tout le reste tombe sur le système de fichiers, et les URLs
inexistantes renvoient un vrai 404 (`public/404.html`, sans script publicitaire :
le règlement interdit les annonces sur les pages d'erreur).

**Coquille de l'app** — `scripts/postbuild-web.mjs` remplace l'ancien
`mv` / `cp` du buildCommand. Il donne à `app.html` un vrai `<head>` (titre,
description, canonical, Open Graph) et un `<noscript>` qui décrit le jeu et
renvoie vers les guides. Plus aucune URL du site ne rend une page blanche.
Le script échoue bruyamment si le template Expo change, pour ne jamais déployer
une coquille non traitée.

**Landing** — repli `<noscript>` sur les animations `.rv` (le contenu ne peut
plus rester invisible), section « Les guides » et liens de pied de page.

## Les rails dans le jeu (16/08, deuxième passe)

Les rails avaient d'abord été démontés d'App.tsx. Ils sont **remontés**, mais
il a fallu régler d'abord un bug qui les rendait inopérants.

**Le bug.** `railSize()` supposait un jeu centré sur 600px, laissant des
gouttières libres. Mesuré sur la production : l'application occupait
**toute la largeur, 0 → 1600px**. Les rails étaient bien rendus, mais placés
derrière le jeu (`zIndex: 0`, pour ne jamais le masquer), donc intégralement
recouverts. Vérifié en injectant deux rails orange vif sur la prod : invisibles,
`elementFromPoint` renvoyait un élément de l'app. Autrement dit, activer
`web_ads` n'aurait produit **aucune impression**.

**Le correctif.** `DesktopStage` (web uniquement) borne le jeu à une colonne
centrée de **900px** au-delà de cette largeur, et fournit cette largeur via
`useStageWidth()` (lib/stage.ts) aux écrans qui se dimensionnent à l'espace
disponible — MainMenu, StoryMap, GuessCountryGame, RoundSummary. Sous 900px de
fenêtre le composant s'efface : mobile et natif strictement inchangés.

`railSize()` dérive désormais ses seuils de la colonne : un rail n'apparaît que
s'il tient dans la gouttière avec 30px de marge de chaque côté. D'où
**160×600 dès 1340px** et **300×600 dès 1620px**, et `railOffset()` qui centre
le rail dans sa gouttière.

Vérifié au navigateur à 1440px et 1920px : menu, mode Globe, carte Histoire et
tutoriel d'accueil rendus dans la colonne, sans débordement ni erreur console,
et les rails visibles dans les gouttières.

⚠️ **Risque restant** : le motif de refus n°1 visait les annonces sur des écrans
sans contenu d'éditeur. `/play` reste un écran de jeu. Tant que `web_ads` est à
`false`, rien ne s'affiche et l'examen n'est pas menacé — c'est pour ça que le
flag ne doit être activé **qu'après** l'approbation du site. Pour consolider,
il faudra enrichir `/play` d'un vrai contenu (règles, conseils, description des
modes) autour du jeu.

## Le refus du 05/09/2026 — quatrième examen

Quatre refus d'affilée, motif « contenu à faible valeur informative ». Audit de
la production, page par page :

**1. Googlebot n'a jamais vu une ligne de code AdSense.** `ads-content.js` ne
chargeait la bibliothèque qu'au-dessus de **1120 px de large**. Googlebot rend
les pages en ~412 px (mobile) et ~1024 px (ordinateur) : les deux passent sous
le seuil. Aucune page du site ne chargeait donc `adsbygoogle.js` du point de vue
de Google, et pas un seul `<ins class="adsbygoogle">` n'existait dans le DOM
qu'il voit. L'accueil, `/play` et `/privacy.html` n'avaient même pas le script
dans le HTML.

*Corrigé* : le code AdSense est désormais dans le `<head>` de toutes les pages
qui ont le droit d'afficher des annonces (`ADSENSE_HEAD`, site/lib/layout.mjs),
accueil et `/play` compris — pas sur `/privacy` ni sur le 404. `ads-content.js`
ne charge plus la bibliothèque, il ne fait plus qu'injecter les unités, toujours
au-dessus de 1120 px seulement.
⚠️ La règle « jamais de bandeau sur mobile » ne repose plus que sur **un seul**
garde-fou : les **Auto ads doivent rester désactivées** dans la console. Avant,
l'absence de bibliothèque en dessous du seuil servait de second filet ; ce filet
n'existe plus.

**2. `/play` était une page vide.** Dix mots de contenu éditorial, indexable,
dans le sitemap — et la destination du bouton « Jouer » de **46 des 96 pages**
du site. Un examinateur qui suit l'appel à l'action principal atterrissait sur
une coquille. C'est mot pour mot le motif n°1 du refus du 16/08, jamais corrigé.

*Corrigé* : `/play` porte maintenant un vrai bloc éditorial sous le jeu
(site/lib/playDoc.mjs) — défi du jour, les 12 modes avec leurs règles, le barème
0–1000, les commandes, compte ou pas, FAQ, liens de pied de page. **963 mots en
français, 913 en anglais.** Le jeu garde exactement une hauteur d'écran
(`#root` en `100dvh`) et le texte se lit en défilant.

**3. Ce qui n'était PAS en cause.** Le contenu des 96 pages est réellement
distinct : chevauchement de 6-grammes entre pages sœurs (`drapeaux-europe` vs
`drapeaux-asie`, etc.) mesuré à **3–5 %**. Rien de dupliqué ni de généré en
série. `ads.txt` et `app-ads.txt` répondent 200 avec le bon éditeur, les URLs
inexistantes renvoient un vrai 404, les pages institutionnelles existent.

**4. Reste à faire.** Une quarantaine de pages tiennent entre 428 et 660 mots.
C'est mince pour AdSense, surtout quand chacune se termine par un bouton vers
l'app. À étoffer si un cinquième refus tombe.

## Le refus du 20/09/2026 — cinquième examen

Motif unique : « contenu à faible valeur informative ». Audit du site tel
qu'AdSense le voit (sitemap + curl, sans JavaScript) :

**1. 70 % du sitemap était du contenu automatique quasi vide.** Le passage à
seize langues (05/09) avait ajouté 238 URL générées par gabarit : pour chacune
des quatorze langues, douze pages de mode de **93 à 109 mots** (un titre, la
phrase de la pop-up « comment jouer », trois conseils, la liste des autres
modes — similarité 0,63 à 0,72 entre pages sœurs), un à-propos de 179 mots et
un contact de 52 mots — **196 pages sur 342, toutes avec le script AdSense
dans le `<head>`**. C'est mot pour mot la définition Google du contenu généré
automatiquement et « thin ». Les 104 pages FR/EN écrites à la main (400 à
1 400 mots, 3–5 % de chevauchement) n'ont jamais été le problème : elles
étaient noyées.

*Corrigé* : les quatorze langues générées ne publient plus que **trois pages**
(accueil, `/xx/play`, confidentialité). Les modes de l'accueil mènent droit au
jeu (`/xx/play?mode=…`), à-propos et contact sont des sections de l'accueil
(`#about`, `#contact`, ~750 mots au total). Les anciennes URL redirigent en
308 (28 règles groupées dans vercel.json, dérivées de `retiredRedirects()` dans
site/lib/generated.mjs et **vérifiées au build**). Sitemap : 342 → 146 URL.
Ne pas recréer de pages par langue sans un contenu propre écrit dans cette
langue.

**2. Les pages de confidentialité générées portaient le script AdSense.**
Contrairement aux versions FR/EN (`ads: false`). Corrigé : `ads: 'false'` dans
le générateur.

**3. La politique de confidentialité niait la publicité.** « Nous ne les
utilisons pas à des fins publicitaires », et pas un mot sur Google, les cookies
publicitaires ou l'opt-out — alors que le règlement AdSense exige exactement
cette divulgation (fournisseurs tiers, cookie DoubleClick, lien vers les
paramètres des annonces / aboutads.info). Corrigé : section « Publicité » en
FR et EN, paragraphe équivalent (`privacy.p4`) dans les quatorze JSON, date de
mise à jour au 20/09/2026.

**4. Reste vrai après ce correctif** : pas d'Auto ads, pas de pub sur mobile,
pas de pub sur `/privacy` ni sur le 404. Les slot ids d'`adsWeb.ts` sont
toujours à vérifier.

## Le 23/11/2026 — préparation du sixième examen

Audit des pages sources (rendu complet, sans JavaScript). Ce qui restait après
le correctif du 20/09 : un site de 146 URL dont l'essentiel était soit généré,
soit fait en série.

**1. Les 36 pages atlas sont sorties de l'index.** Leur substance est un tableau
généré depuis les données du jeu (pays, capitales, drapeaux par continent),
avec ~450 mots de texte autour. Elles restent en ligne et liées depuis les
guides, mais portent `noindex, follow`, sortent du sitemap, perdent leurs
hreflang et **n'ont plus le script AdSense**.

**2. Les quatorze langues générées aussi** (accueil, `/xx/play`,
confidentialité) : leurs phrases sont assemblées depuis les catalogues de
l'app et se recoupent. Même traitement. Le jeu lui-même marche toujours dans
ces langues ; les pubs in-game chargent leur script elles-mêmes (`adsWeb.ts`).
Règle unique dans `indexable()` (site/lib/routes.mjs).

**3. Les 24 pages de mode deviennent 6.** Douze modes × deux langues, 420 à
540 mots chacune, toutes sur le même plan autour d'un bouton « Jouer » : le
profil « pages en série ». Regroupées en trois pages longues par langue, plus
Rankle qui garde la sienne (elle porte sa grappe de quatre pages) :

| Page | FR | EN | Modes |
| --- | --- | --- | --- |
| Quiz de géographie | `/quiz-geographie/` | `/en/geography-quiz/` | drapeaux, capitales, silhouettes, devine le pays, histoire |
| Jeux de carte | `/jeux-de-carte/` | `/en/map-games/` | globe 3D, frontières, plus ou moins |
| Défi du jour, duels, classé | `/defi-du-jour/` | `/en/daily-challenge/` | défi du jour, duels en ligne, mode classé |

1 300 à 2 400 mots de texte par page, hors tableaux. Les tableaux de 195
lignes (drapeaux, capitales, superficies, voisins, population) n'y sont plus :
c'est du contenu généré, déjà présent dans les pages atlas. Les anciennes URL
redirigent en 308 vers la page du groupe, à l'ancre du mode (`#flags`,
`#globe`…) — `retiredModeRedirects()`, recopié dans vercel.json et vérifié au
build. `{{link:mode-flags}}` dans un fragment résout tout seul vers l'ancre.

**Résultat** : sitemap 146 → 52 URL, toutes écrites à la main, toutes en FR et
EN.

**À faire par Paul** : après le déploiement, vérifier que
https://playgeog.com/sitemap.xml compte 52 URL et que /jeu-drapeaux/ redirige
vers /quiz-geographie/#flags. Puis **attendre deux à trois semaines** (le temps
que Google réexplore et que le trafic venu des annuaires de jeux quotidiens
apparaisse) avant de cliquer sur « Demander un examen ».

## Répartition cible des formats

| Surface | Format | État |
| --- | --- | --- |
| Pages de contenu, **ordi ≥1120px** | 2 rails verticaux (160×600, ou 300×600 ≥1520px) + 1 pavé 336×280 dans l'article | injectés par `public/ads-content.js` |
| Pages de contenu, **mobile et tablette** | **aucune publicité, jamais** | garanti par le code |
| Écrans de jeu, **ordi ≥1340px** | 2 rails verticaux dans les gouttières de la colonne de jeu | remontés le 16/08, sous flag `web_ads` |
| Écrans de jeu, **mobile et tablette** | **aucun rail** | garanti par `railSize()` |
| Écrans de jeu, toutes tailles | Rewarded + interstitiel (Ad Placement API, format prévu pour les jeux) | accepté le 14/12, sous flag `web_ad_breaks` |
| Pages d'erreur (`/404`) | aucune publicité | conforme |

## ⚠️ NE PAS activer les Auto ads

Règle produit : **jamais de bandeau publicitaire sur mobile.** Les « Auto ads »
d'AdSense font exactement l'inverse — elles décident seules des formats et
placent en priorité des bandeaux d'ancrage collés en bas de l'écran mobile. Elles
doivent donc rester **désactivées** dans la console.

Les emplacements sont pilotés par le code à la place, dans
[public/ads-content.js](public/ads-content.js) :

- rien n'est injecté en dessous de 1120px de large ou 660px de haut ;
- mieux, **la bibliothèque AdSense n'est même pas chargée** sous ce seuil : sur
  téléphone, le script `adsbygoogle` n'existe pas dans la page, donc des Auto ads
  activées par erreur n'auraient rien à quoi s'accrocher ;
- une unité dont le slot id est vide est simplement ignorée.

Vérifié au navigateur sur le build : 0 requête publicitaire à 390px et à 900px,
2 rails à 1440px.

Le troisième slot (`inArticle`, format « In-article ») n'existe pas encore :
créer l'unité dans la console et coller son id dans `SLOTS.inArticle`. Tant
qu'il est vide, seuls les deux rails s'affichent.

## À faire par Paul

0. **Dans la console AdSense** (Sites → playgeog.com) : cocher « Je confirme
   que j'ai corrigé les problèmes » puis « Demander un examen » — **après** le
   déploiement du 20/09 (vérifier que https://playgeog.com/sitemap.xml compte
   146 URL et que /es/juego-de-banderas/ redirige vers /es/play?mode=quiz-flag).
   Vérifier aussi Annonces → « Annonces automatiques » sur DÉSACTIVÉ pour
   playgeog.com, et Confidentialité et messages → créer le message RGPD
   (obligatoire pour servir en UE ; la politique de confidentialité promet
   désormais ce consentement).
1. **Déployer le web** sur Vercel (le contenu doit être en ligne avant la
   demande d'examen).
2. **Vérifier dans la console AdSense** que les deux unités display existent
   bien et correspondent aux ids codés en dur dans
   [src/lib/adsWeb.ts](src/lib/adsWeb.ts) (`2383979543` et `7231760353`). Ces
   ids n'ont jamais servi : si ce sont des placeholders, les rails ne
   diffuseront jamais rien le jour où on les remontera.
3. **Demander le nouvel examen** : AdSense → Sites → playgeog.com → Demander un
   examen. Compter de quelques jours à deux semaines.
4. **RGPD** : AdSense → Confidentialité et messages → créer le message de
   consentement. Sans lui, publicités non personnalisées en UE, donc revenus
   nettement plus faibles.

## Après l'approbation

- **Les pubs display des pages de contenu s'affichent toutes seules** dès que le
  site est approuvé : les unités sont déjà dans les pages, elles restent vides
  en attendant. Aucun redéploiement, et surtout **pas d'Auto ads** (voir plus
  haut). Vérifier simplement que les slot ids sont les bons.
- **Activer le rewarded web** : `UPDATE public.feature_flags SET enabled = true
  WHERE key = 'web_ads';` (effet en ~5 min, le temps du cache des flags).
  ⚠️ `rewarded_ads` étant déjà à `true`, ce flag allume le rewarded web d'un
  seul coup. L'interstitiel reste éteint tant que `interstitial_ads_v2` est à
  `false`.
- **Remonter éventuellement les rails desktop dans le jeu** : réinsérer
  `<SideRailAds />` dans App.tsx. À ne faire qu'après avoir enrichi `/play` en
  vraie page (titre, description du mode, règles, conseils autour de l'app),
  sinon on retombe sous le motif n°1. C'est le pattern des portails de jeux.

## Kill-switch

- `web_ads` à `false` coupe tout le web côté application.
- Les Auto ads se coupent depuis la console AdSense.
- Les claims restent 100 % côté serveur, le flag est revérifié dans les RPC.

## Tester avant l'approbation

En dev (`npm run web`), le script est injecté avec `data-adbreak-test="on"` :
les ad breaks rewarded/interstitiel montrent de fausses pubs Google, sans risque
de sanction. Pour tester sur un preview Vercel, passer temporairement
`FORCE_ADBREAK_TEST = true` dans `adsWeb.ts` (et le remettre à `false` avant la
prod). Les unités display, elles, ne servent rien tant que le site n'est pas
approuvé — c'est normal.
