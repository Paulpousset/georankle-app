/**
 * Échelle d'interface du web sur écran d'ordinateur.
 *
 * Le jeu est dessiné pour un téléphone : polices de 9 à 17 px, cartes bornées
 * à 400 px, pastilles de 22 px. Rendues telles quelles sur un 27 pouces, ces
 * valeurs paraissent petites — d'où, un temps, un agrandissement global de
 * l'app entière par un `zoom` CSS unique posé sur `<body>` (plutôt que de
 * dupliquer 700 `fontSize` en version « desktop »).
 *
 * Historique : désactivé le 26/08 (`UI_SCALE_MAX` à 1, Paul préférait alors
 * le web « dézoomé à 80 % »), puis RÉACTIVÉ le 14/12 : sur un portable de
 * 15 pouces (1440 × 900, 1536 × 864, 1920 × 1080), l'app rendue 1:1 avait
 * des textes de 9 à 13 px et des cartes de 400 px perdues au milieu d'une
 * colonne de 1 136 px — « tout est trop petit, ça ne prend pas l'écran ».
 * Le décor de DesktopStage remplit bien les gouttières, mais il ne rend pas
 * lisible un jeu dessiné pour un téléphone.
 *
 * Le natif n'est jamais concerné (provider inerte), ni le web mobile, ni les
 * fenêtres de moins de ~1 260 px de large (facteur ≤ 1,05 → 1).
 *
 * Conséquence importante tant qu'un zoom est en vigueur : les px de mise en
 * page de l'app (les « unités ») ne sont plus les px CSS de la fenêtre.
 * `useWindowDimensions()` renvoie la fenêtre en px CSS, donc TROP GRAND d'un
 * facteur `scale` pour dimensionner du contenu. Il faut lire :
 *   - `useStageWidth()` (lib/stage) pour une largeur de contenu,
 *   - `useViewport()`   ici,        pour la fenêtre en unités de mise en page,
 *   - et diviser par `useUiScale()` toute coordonnée venue du DOM
 *     (`measureInWindow`, qui répond en px CSS, donc zoomés).
 * Ces appels restent justes à l'identique sous facteur 1 : ne pas les
 * démonter, sans quoi remonter la molette recasserait tout.
 */
import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Largeur de fenêtre à partir de laquelle l'app serait agrandie. En dessous,
 * on ne touche à rien : c'est le territoire des téléphones, des tablettes et
 * des petits portables, où la mise en page téléphone est déjà à la bonne
 * taille. Le facteur vaut largeur ÷ cette valeur, plafonné.
 */
export const UI_SCALE_BASE_WIDTH = 1200;

/**
 * Hauteur minimale, en unités de mise en page, qu'on garantit aux écrans. Les
 * écrans de jeu sont conçus pour un téléphone (~650 px de haut utile) : si on
 * agrandissait sans regarder la hauteur, une fenêtre large mais courte
 * (1600 × 700) se retrouverait avec 440 unités de haut et tronquerait les
 * boutons sous le globe.
 */
export const UI_SCALE_MIN_HEIGHT = 640;

/**
 * Le plafond d'agrandissement. 1,4 : un portable 1440 × 900 passe à 1,2, un
 * 1536 × 864 (15 pouces Windows à 125 %) à 1,25, un écran 1080p à 1,4. Plus
 * haut, un 27 pouces commencerait à ressembler à une loupe ; plus bas, un
 * 1080p de portable retombe dans le « trop petit ». La garantie de hauteur
 * (UI_SCALE_MIN_HEIGHT) borne de toute façon les fenêtres larges mais courtes.
 */
export const UI_SCALE_MAX = 1.4;

/**
 * Facteur d'agrandissement pour une fenêtre donnée. Pur — testé unitairement.
 *
 * Renvoie exactement 1 (donc aucun zoom posé) tant que le gain resterait
 * imperceptible, et se tronque au pas de 0,05 — par le bas, pour ne jamais
 * dépasser la garantie de hauteur — histoire d'éviter les facteurs à rallonge
 * qui sèment des demi-pixels partout.
 *
 * `max` n'est là que pour que les tests puissent exercer la courbe sans
 * dépendre du réglage du jour : l'app appelle toujours la fonction à deux
 * arguments.
 */
export function computeUiScale(
  windowWidth: number,
  windowHeight: number,
  max: number = UI_SCALE_MAX,
): number {
  const raw = Math.min(
    windowWidth / UI_SCALE_BASE_WIDTH,
    windowHeight / UI_SCALE_MIN_HEIGHT,
    max,
  );
  if (!Number.isFinite(raw) || raw <= 1.05) return 1;
  return Math.floor(raw * 20) / 20;
}

/** 1 = pas de mise à l'échelle (natif, web mobile, petites fenêtres). */
export const UiScaleContext = createContext(1);

/** Facteur d'agrandissement en vigueur. */
export function useUiScale(): number {
  return useContext(UiScaleContext);
}

/**
 * La fenêtre exprimée dans les unités de mise en page de l'app — ce que
 * `useWindowDimensions()` renvoie tant qu'aucun zoom n'est posé. À utiliser
 * dès qu'on dimensionne ou positionne du contenu par rapport à l'écran.
 */
export function useViewport(): { width: number; height: number } {
  const { width, height } = useWindowDimensions();
  const scale = useUiScale();
  return { width: width / scale, height: height / scale };
}
