import { assetUrl } from '../../lib/assets.js';
import { ASSET_PATHS } from './constants.js';

export function loadTerrainAssets({ onReady, onError }) {
  const images = {
    terrain: new Image(),
    werewolf: new Image(),
    werewolfDeath: new Image(),
    werewolfFemale: new Image(),
    werewolfFemaleDeath: new Image(),
    werewolfGray: new Image(),
    werewolfGrayDeath: new Image(),
    pilgrim: new Image(),
    pilgrimFemale: new Image(),
    hunter: new Image(),
    hunterDeath: new Image(),
    hunterFemale: new Image(),
    hunterFemaleDeath: new Image(),
    pilgrimDeath: [new Image(), new Image(), new Image(), new Image()],
    pilgrimFemaleDeath: [new Image(), new Image(), new Image(), new Image()],
    transform: new Image(),
    transformFemale: new Image(),
    trees: [new Image(), new Image(), new Image()],
    ghost: new Image(),
    skeleton: new Image(),
  };

  let loaded = 0;
  const loadTotal =
    17 + images.pilgrimDeath.length + images.pilgrimFemaleDeath.length + images.trees.length;

  function onAssetLoad() {
    loaded += 1;
    if (loaded === loadTotal) onReady(images);
  }

  function watch(img, src, label) {
    img.onload = onAssetLoad;
    img.onerror = () => onError(label);
    img.src = assetUrl(src);
  }

  const pageUrl = new URL(window.location.href);
  const grayWolf = pageUrl.searchParams.get('wolf') === 'gray' || pageUrl.hash === '#wolf=gray';
  watch(images.terrain, ASSET_PATHS.terrain, 'assets/terrain-hd.png');
  watch(
    images.werewolf,
    grayWolf ? ASSET_PATHS.werewolfGray : ASSET_PATHS.werewolf,
    grayWolf ? 'gray werewolf sheet' : 'werewolf sheet',
  );
  watch(
    images.werewolfDeath,
    grayWolf ? ASSET_PATHS.werewolfGrayDeath : ASSET_PATHS.werewolfDeath,
    grayWolf ? 'gray werewolf death sheet' : 'werewolf death sheet',
  );
  watch(images.werewolfFemale, ASSET_PATHS.werewolfFemale, 'female werewolf sheet');
  watch(images.werewolfFemaleDeath, ASSET_PATHS.werewolfFemaleDeath, 'female werewolf death sheet');
  watch(images.werewolfGray, ASSET_PATHS.werewolfGray, 'gray werewolf sheet');
  watch(images.werewolfGrayDeath, ASSET_PATHS.werewolfGrayDeath, 'gray werewolf death sheet');
  watch(images.pilgrim, ASSET_PATHS.pilgrim, 'pilgrim sheet');
  watch(images.pilgrimFemale, ASSET_PATHS.pilgrimFemale, 'pilgrim female sheet');
  watch(images.hunter, ASSET_PATHS.hunter, 'hunter sheet');
  watch(images.hunterDeath, ASSET_PATHS.hunterDeath, 'hunter death sheet');
  watch(images.hunterFemale, ASSET_PATHS.hunterFemale, 'hunter female sheet');
  watch(images.hunterFemaleDeath, ASSET_PATHS.hunterFemaleDeath, 'hunter female death sheet');
  watch(images.transform, ASSET_PATHS.transform, 'transform sheet');
  watch(images.transformFemale, ASSET_PATHS.transformFemale, 'female transform sheet');
  watch(images.ghost, ASSET_PATHS.ghost, 'ghost sheet');
  watch(images.skeleton, ASSET_PATHS.skeleton, 'skeleton');
  images.pilgrimDeath.forEach((img, i) => {
    watch(img, `./assets/pilgrim/death-${i}.png`, `pilgrim death ${i}`);
  });
  images.pilgrimFemaleDeath.forEach((img, i) => {
    watch(img, `./assets/pilgrim-female/death-${i}.png`, `pilgrim female death ${i}`);
  });
  images.trees.forEach((img, i) => {
    watch(img, `./assets/trees/pine-${i}.png`, `pine tree ${i}`);
  });

  return images;
}
