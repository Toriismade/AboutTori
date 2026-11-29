/*
 * Single source of truth for the Works & Trials lists.
 *
 * link   — where a click goes.
 *          · A real URL (itch.io, GitHub Pages, YouTube…) opens in a new tab.
 *          · "figma.com/sites" (the Figma default) or an empty string opens the
 *            project's own page: projects/<slug>.html
 * cover  — image that slides out of the record crate on hover.
 *          Leave empty to use the generated typographic sleeve.
 * tag    — optional third caption line under the crate (e.g. "/game jam").
 */
window.TORI_PROJECTS = {
  works: [
    { slug: 'subharmonic',      date: 'NOV 2026', title: 'Subharmonic',              category: 'Game Design',              link: 'https://000w000.itch.io/subharmonic', cover: '../../assets/images/subharmonic.webp' },
    { slug: 'naturaid',         date: 'JAN 2026', title: 'Naturaid',                 category: 'UI&UX Design',             link: 'figma.com/sites', cover: '../../assets/projects/covers/naturaid.jpg' },
    { slug: 'hit-it-off',       date: 'NOV 2025', title: 'hit it off',               category: 'Installation',             link: 'figma.com/sites', cover: '../../assets/projects/covers/hit-it-off.jpg' },
    { slug: 'rewilding',        date: 'NOV 2025', title: 'Rewilding',                category: 'Installation & Experiment', link: 'figma.com/sites', cover: '../../assets/projects/covers/rewilding.png' },
    { slug: 'hushroom-cafe',    date: 'SEP 2025', title: 'hushroom cafe',            category: 'UX & Brand Design',        link: 'figma.com/sites', cover: '../../assets/projects/covers/hushroom-cafe.jpg' },
    { slug: 'little-aunt',      date: 'SEP 2024', title: 'Little Aunt Official Web', category: 'Brand & Web',              link: 'figma.com/sites', cover: '../../assets/projects/covers/little-aunt.png' },
    { slug: 'uniquestudio-sso', date: 'MAY 2024', title: 'UniqueStudio SSO',         category: 'UI Design',                link: 'figma.com/sites', cover: '../../assets/projects/covers/uniquestudio-sso.png' }
  ],
  trials: [
    { slug: 'unsymbolized-feeling', date: 'NOV 2026', title: 'Unsymbolized Feeling', category: 'Eye-tracking simulation',      link: 'https://toriismade.github.io/Misc_trials/Unsymbolized_live/', cover: '../../assets/projects/covers/unsymbolized-feeling.jpg' },
    { slug: 'hand-murmuration',     date: 'NOV 2026', title: 'Hand Murmuration',     category: 'Hand-tracking Prototype',      link: 'https://toriismade.github.io/CT1_Fall_2026/week8/homework/', cover: '../../assets/projects/covers/hand-murmuration.jpg' },
    { slug: 'before-we-blink',      date: 'OCT 2026', title: 'Before We Blink',      category: 'Battle Sandbox',               link: 'https://toriismade.github.io/Misc_trials/EscapeSimulation/', cover: '../../assets/projects/covers/before-we-blink.jpg' },
    { slug: 'calcifer',             date: 'SEP 2026', title: 'Calcifer',             category: 'Digital Companion Prototype',  link: 'figma.com/sites', cover: '../../assets/projects/covers/calcifer.jpg' },
    { slug: 'taihu-stones',         date: 'JUL 2025', title: 'Taihu Stones',         category: 'Mediapipe & TD Prototype',     link: 'figma.com/sites', cover: '../../assets/projects/covers/taihu-stones.png' },
    { slug: 'the-xun',              date: 'MAY 2025', title: 'The Xun',              category: 'Web',                          link: 'figma.com/sites', cover: '../../assets/projects/covers/the-xun.png' },
    { slug: 'op10',                 date: 'MAY 2024', title: 'Op.10',                category: 'Music Visualization Practice', link: 'https://www.youtube.com/watch?v=3wUjLGtvmso', cover: '../../assets/projects/covers/op10.png' },
    { slug: 'unfold',           date: 'JUN 2023', title: 'Unfold',                   category: 'UI Design',                link: 'figma.com/sites', cover: '../../assets/projects/covers/unfold.png' }
  ]
};

/* A link counts as "not set yet" when it is empty or still the Figma Sites default. */
window.TORI_isPlaceholderLink = function (link) {
  return !link || /(^|\/\/|\.)figma\.com\/sites\/?$/i.test(String(link).trim()) || /^figma\.com\/sites/i.test(String(link).trim());
};
