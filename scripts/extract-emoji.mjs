// Writes the client's unicode emoji table (module 13474: names, surrogates, categories, skin tone variants and
// the lookup maps the markdown rules use) to packages/messages/src/Emoji/emojiData.json, without sprite data.
//
//   node scripts/extract-emoji.mjs [<modules dir>]      (default .cache/build-new/modules)
import fs from 'node:fs';
import path from 'node:path';

const modules = path.resolve(process.argv[2] ?? '.cache/build-new/modules');
const src = fs.readFileSync(path.join(modules, '13474.js'), 'utf8').replace(/^\/\/.*\n/, '');
const module = { exports: {} };
(0, eval)(src)(module, module.exports, () => ({}));
const { emojis, emojisByCategory, nameToEmoji, surrogateToEmoji } = module.exports;

// Most map entries follow from the table (every name of an emoji, the first emoji with a surrogate); only the
// others (skin tone aliases, surrogates without their variation selector) are stored.
const derivedNames = {};
emojis.forEach((emoji, index) => emoji.names.forEach((name) => (derivedNames[name] = index)));
const derivedSurrogates = {};
emojis.forEach((emoji, index) => {
  if (!(emoji.surrogates in derivedSurrogates)) derivedSurrogates[emoji.surrogates] = index;
});
const extraNames = Object.fromEntries(Object.entries(nameToEmoji).filter(([name, i]) => derivedNames[name] !== i));
const extraSurrogates = Object.fromEntries(
  Object.entries(surrogateToEmoji).filter(([surrogate, i]) => derivedSurrogates[surrogate] !== i),
);
if (Object.keys(derivedNames).some((name) => !(name in nameToEmoji)))
  throw new Error('a name is missing from nameToEmoji');

// The variants of each emoji with skin tones, by tone (light to dark). Emoji of two people also have variants
// with two different tones, which the picker never shows.
const TONES = ['1f3fb', '1f3fc', '1f3fd', '1f3fe', '1f3ff'];
const diversity = {};
emojis.forEach((emoji, index) => {
  if (emoji.diversityChildren == null) return;
  diversity[index] = TONES.map(
    (tone) =>
      emoji.diversityChildren.find(
        (child) => emojis[child].diversity?.length === 1 && emojis[child].diversity[0] === tone,
      ) ?? null,
  );
});

// Emoji of two people stay untoned in the picker, whatever skin tone is chosen.
const multiDiversity = emojis.flatMap((emoji, index) => (emoji.hasMultiDiversity ? [index] : []));

const out = path.resolve('packages/messages/src/Emoji/emojiData.json');
fs.writeFileSync(
  out,
  JSON.stringify({
    emojis: emojis.map((emoji) => [emoji.names.join(','), emoji.surrogates]),
    categories: emojisByCategory,
    diversity,
    multiDiversity,
    extraNames,
    extraSurrogates,
  }) + '\n',
);
console.log(`${emojis.length} emojis -> ${path.relative(process.cwd(), out)} (${fs.statSync(out).size} bytes)`);
