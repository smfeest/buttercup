import * as cheerio from 'cheerio';
import fs from 'node:fs/promises';
import { pid } from 'node:process';

const iconsPath = 'src/Buttercup.Web/icons';
const spritesPath = `${iconsPath}/sprites`;

const buildSprite = async (spriteName, icons) => {
  const symbols = await Promise.all(
    icons.map(async (icon) => {
      const raw = await fs.readFile(
        `node_modules/lucide-static/icons/${icon}.svg`,
        'utf8',
      );
      const $ = cheerio.load(raw, { xmlMode: true });

      const $svg = $('svg');
      const $symbol = $(`<symbol id="icon-${icon}" />`);
      const attributes = $svg.attr();

      for (const name in attributes) {
        if (!['class', 'height', 'width', 'xmlns'].includes(name)) {
          $symbol.attr(name, attributes[name]);
        }
      }

      $symbol.append($svg.children());

      return $.xml($symbol);
    }),
  );

  const sprite = `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>`;

  const tempFile = `${spritesPath}/${spriteName}.${pid}.tmp`;
  await fs.writeFile(tempFile, sprite);
  await fs.rename(tempFile, `${spritesPath}/${spriteName}.svg`);
};

const sprites = JSON.parse(
  await fs.readFile(`${iconsPath}/sprites.json`, 'utf-8'),
);
await fs.rm(spritesPath, { force: true, recursive: true });
await fs.mkdir(spritesPath, { recursive: true });
await Promise.all(
  Object.entries(sprites).map(([name, icons]) => buildSprite(name, icons)),
);
