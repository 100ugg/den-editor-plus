"use strict";
// Den Editor+ edits to the official app's gui/components/GameScreen.js: where
// the full screen / log out panel sits.
// - Room beside the game (a wide window): the panel sits inside the right
//   border, clear of the game, with no arrow.
// - No room (full screen): only its blue arrow shows at the window edge;
//   clicking it slides the panel out, flush with the edge.
// The official app decides "room" from a hidden 12vh box and parks the panel
// half over the game, so both are replaced.

const TRAY_W = "var(--game-height) * 0.13 * var(--button-tray-scale)";
const BORDER_W = "(100vw - var(--game-width)) / 2";

const EDITS = [
  [
    "          #floating-button-tray {\n            left: 99%;\n",
    `          #floating-button-tray {\n            left: calc(100% + ${BORDER_W});\n`
  ],
  [
    "          #floating-button-tray.expanded {\n            left: calc(91% + (100vw - var(--game-width)) / 2);\n          }\n",
    `          #floating-button-tray.expanded {\n            left: calc(100% + ${BORDER_W} - ${TRAY_W});\n          }\n\n` +
    `          #floating-button-tray.docked {\n            left: calc(100% + (${BORDER_W} - ${TRAY_W}) / 2);\n          }\n`
  ],
  [
    "      const observer = new IntersectionObserver((entries, observer) => {\n" +
    "        if (entries[0].isIntersecting) {\n" +
    "          this.floatingContainerElem.expandable = false;\n" +
    "          this.floatingContainerElem.expanded = true;\n" +
    "        }\n" +
    "        else {\n" +
    "          this.floatingContainerElem.expandable = true;\n" +
    "        }\n" +
    "      }, {\n" +
    "        root: null,\n" +
    "        rootMargin: \"-6%\",\n" +
    "        threshold: 0.0,\n" +
    "      });\n" +
    "      observer.observe(this.dockedContainerElem);\n",
    "      // Den Editor+: docks in the right border when the whole panel fits there.\n" +
    "      // The arrow only shows in full screen; a window keeps the panel open.\n" +
    "      const gameElem = this.shadowRoot.getElementById(\"flash-game-container\");\n" +
    "      this.fitTray = () => {\n" +
    "        const tray = this.floatingContainerElem;\n" +
    "        const docked = (this.gameFrameElem.clientWidth - gameElem.clientWidth) / 2 >= tray.offsetWidth;\n" +
    "        const full = window.innerWidth >= screen.width && window.innerHeight >= screen.height;\n" +
    "        tray.classList.toggle(\"docked\", docked);\n" +
    "        tray.expandable = full && !docked;\n" +
    "        if (!tray.expandable) tray.expanded = true;\n" +
    "      };\n" +
    "      new ResizeObserver(this.fitTray).observe(this.gameFrameElem);\n"
  ],
  [
    "        if (flashVars.webRefPath !== \"create_account\") {\n          this.floatingContainerElem.expanded = true;\n        }\n",
    "        if (flashVars.webRefPath !== \"create_account\") {\n          this.floatingContainerElem.expanded = true;\n        }\n        this.fitTray();\n"
  ]
];

// Returns the edited text, or null if the file isn't what we expect.
module.exports = text => {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  let s = text.replace(/\r\n/g, "\n");
  for (const [from, to] of EDITS) {
    if (s.split(from).length !== 2) return null;
    s = s.replace(from, to);
  }
  return s.replace(/\n/g, eol);
};
