// Single source of truth: the page, the embed image and discord.md are all built from this.
// Inline markup: **bold** only.

export const meta = {
  title: 'Dell PowerEdge Model Decoder',
  repo: 'https://github.com/rebrch/discord-embed-poweredge',
  // Discord markdown; [text](<url>) links. Plain-text forms are derived for the embed tags and the image.
  // Discord embed description (og:description), one entry per line
  description: [
    'PowerEdge generations worth buying, and what the suffixes mean.',
    'Anything before 13th Gen is e-waste or retrolab material.',
  ],
  // Contribution line: under the title on the page, in the image and in discord.md (not in the embed description)
  contribute: 'This list is not complete, you can help by [expanding it](<https://github.com/rebrch/discord-embed-poweredge>)',
};

// tier sets the colour (see CONTRIBUTING.md): good | pricey | expensive | new
export const generations = [
  { gen: '13th', intel: 'Haswell / Broadwell (E5 v3/v4)', amd: null, tier: 'good', price: 'Super cheap', note: 'Still worth using.' },
  { gen: '14th', intel: 'Skylake / Cascade Lake', amd: 'EPYC Naples', tier: 'good', price: 'Affordable', note: 'Skylake super cheap, Cascade Lake getting cheap fast.' },
  { gen: '15th', intel: 'Ice Lake', amd: 'EPYC Rome / Milan', tier: 'pricey', price: 'Expensive', note: 'Coming down in price. Still fairly new; configs get complicated.' },
  { gen: '16th', intel: 'Sapphire / Emerald Rapids', amd: 'EPYC Genoa / Bergamo / Siena', tier: 'expensive', price: 'Fairly expensive', note: 'Slowly being cycled out.' },
  { gen: '17th', intel: 'Sierra Forest / Granite Rapids', amd: 'EPYC Turin', tier: 'new', price: 'New, expensive', note: '' },
];

export const preGen = 'Anything **before 13th Gen** is e-waste, or for retrolabbing.';

export const naming = [
  '**X** = last digit of the generation: R7**3**0 = 13th Gen, R7**4**0 = 14th Gen.',
  '**R** = Rackmount, **T** = Tower.',
];

export const models = [
  { code: 'R2X0', size: '1U', sockets: '1S', note: 'Desktop socket. Optional hot-swap HDD & PSU.' },
  { code: 'R3X0', size: '1U', sockets: '1S', note: 'Desktop socket. Small server; **good starter server**.' },
  { code: 'R4X0', size: '1U', sockets: '2S', note: 'A bit longer. Most have 8 hot-swap SFF bays, hot-swap PSU.' },
  { code: 'R5X0', size: '2U', sockets: '2S', note: 'Larger 2U, many config options, more PCIe.' },
  { code: 'R6X0', size: '1U', sockets: '2S', note: 'Highly compute dense. Plenty of PCIe & RAM slots.' },
  { code: 'R7X0', size: '2U', sockets: '2S', note: 'SFF or LFF configs. Plenty of PCIe & RAM capacity.' },
  { code: 'R8X0', size: '2U', sockets: '2/4S', note: 'Extreme compute. R840: extra deep, 4-socket.' },
  { code: 'R9X0', size: '3U/4U', sockets: '4S', note: 'Extreme compute. R940: 3U 2/4S, R960: 4U 2/4S.' },
];

export const variants = [
  { code: 'XD / XD2', note: 'Maximized drive capacity.' },
  { code: 'XS', note: '15th Gen: upgraded lower SKUs. R750xs ≈ R550.' },
  { code: 'XA', note: 'GPU-focused systems.' },
  { code: 'XR', note: 'Rugged, for extreme environments.' },
  { code: 'OEMR', note: 'Same server without Dell branding.' },
];

// RAM generation by server generation
export const ram = [
  { gens: '13th – 15th Gen', type: 'DDR4' },
  { gens: '16th Gen and newer', type: 'DDR5' },
];

export const amd = {
  rule: 'Models ending in **15** or **25** (R6515, R7525) have **AMD** CPUs.',
  warn: 'AVOID AMD versions of 13th Gen or older!',
};
