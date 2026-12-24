import { assetUrl } from '../../lib/assets.js';
import { ASSET_PATHS } from './constants.js';

export function loadTerrainAssets({ onReady, onError }) {
  const images = {
    terrain: new Image(),
    werewolf: new Image(),
    werewolfDeath: new Image(),
    pilgrim: new Image(),
    pilgrimDeath: [new Image(), new Image(), new Image(), new Image()],
    transform: new Image(),
    trees: [new Image(), new Image(), new Image()],
    ghost: new Image(),
    skeleton: new Image(),
  };

  let loaded = 0;
  const loadTotal = 7 + images.pilgrimDeath.length + images.trees.length;

  function onAssetLoad() {
    loaded += 1;
    if (loaded === loadTotal) onReady(images);
  }

  function watch(img, src, label) {
    img.onload = onAssetLoad;
    img.onerror = () => onError(label);
    img.src = assetUrl(src);
  }

  watch(images.terrain, ASSET_PATHS.terrain, 'assets/terrain-hd.png');
  watch(images.werewolf, ASSET_PATHS.werewolf, 'werewolf sheet');
  watch(images.werewolfDeath, ASSET_PATHS.werewolfDeath, 'werewolf death sheet');
  watch(images.pilgrim, ASSET_PATHS.pilgrim, 'pilgrim sheet');
  watch(images.transform, ASSET_PATHS.transform, 'transform sheet');
  watch(images.ghost, ASSET_PATHS.ghost, 'ghost sheet');
  watch(images.skeleton, ASSET_PATHS.skeleton, 'skeleton');
  images.pilgrimDeath.forEach((img, i) => {
    watch(img, `./assets/pilgrim/death-${i}.png`, `pilgrim death ${i}`);
  });
  images.trees.forEach((img, i) => {
    watch(img, `./assets/trees/pine-${i}.png`, `pine tree ${i}`);
  });

  return images;
}
