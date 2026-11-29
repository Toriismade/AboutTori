# Version: isometric crate (Nov 28, 2026)

A frozen copy of the site as it was at git commit `1291a96`
("add calcifer prototype jpg"): the record crate seen from the side at
an angle, sleeves standing upright in a row, and a hover that pulls the
chosen sleeve out of the row.

Open `versions/isometric-crate/index.html` to see it. The pages share
the images in the main `assets/` folder, so keep this folder where it is.

## Bring it back as the main site

Copy these files over the ones at the top of the repo:

| from this folder        | to                     |
|-------------------------|------------------------|
| `css/style.css`         | `css/style.css`        |
| `js/main.js`            | `js/main.js`           |

Then, in the copied files, change `../../assets/` back to `assets/`.
`index.html`, `js/projects.js` and the project pages have changed since,
so copy only the two files above unless you want the older text too.

With git you can also restore the whole site at that point:

    git checkout 1291a96 -- css/style.css js/main.js
