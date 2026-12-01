"use strict";
// Builds "Animal Jam Classic - Den Editor+": a separate copy of your own
// official AJ Classic app with the den editor added. The official app is only
// read, never changed. Run by "Build Den Editor+.bat" on the official app's
// own exe (ELECTRON_RUN_AS_NODE), so nothing needs installing. Node 12.
//
//   build.js           build or rebuild the copy
//   build.js --remove  delete the copy, its data folder and its shortcuts
const fs = require("fs");
const path = require("path");
const os = require("os");
const {execFileSync} = require("child_process");

const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
const ROAMING = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
const OFFICIAL = path.join(LOCAL, "Programs", "aj-classic");
const NAME = "Animal Jam Classic - Den Editor+";
const LINK = "DEN EDITOR+";
const TARGET = path.join(LOCAL, "Programs", NAME);
const DATA = path.join(ROAMING, "AJ Classic Den Editor+");
const MARKER = path.join("resources", "app", "den-editor.json");
const HERE = path.join(__dirname, "app");

const say = msg => console.log(msg);

function fail (msg) {
  console.log("\n" + msg + "\n");
  process.exit(1);
}

// Copies a folder. Inside the official app.asar this works too: Electron's
// fs reads asar archives like folders.
function copyDir (from, to, skip) {
  fs.mkdirSync(to, {recursive: true});
  for (const name of fs.readdirSync(from)) {
    if (skip && skip(name)) continue;
    const a = path.join(from, name);
    const b = path.join(to, name);
    if (fs.statSync(a).isDirectory()) copyDir(a, b);
    else fs.writeFileSync(b, fs.readFileSync(a));
  }
}

function unexpected (file) {
  fail(`The official app's ${file} isn't what this builder expects, so nothing was built.\n` +
    "AJ has probably changed the app. Check for a newer Den Editor+.");
}

// Replaces exactly one occurrence, or stops the build.
function replaceOnce (text, from, to, file) {
  const parts = text.split(from);
  if (parts.length !== 2) unexpected(file);
  return parts[0] + to + parts[1];
}

// Shortcuts are called LINK; older builds used NAME, so those go too.
function shortcuts (create) {
  const make = [
    `$s = $w.CreateShortcut((Join-Path $d '${LINK}.lnk'))`,
    `$s.TargetPath = '${path.join(TARGET, "AJ Classic.exe")}'`,
    `$s.WorkingDirectory = '${TARGET}'`,
    `$s.IconLocation = '${path.join(TARGET, "resources", "app", "den-editor.ico")}'`,
    "$s.Save()",
  ].join("; ");
  const ps = [
    "$w = New-Object -ComObject WScript.Shell",
    "foreach ($d in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {",
    `  foreach ($n in @('${NAME}', '${LINK}')) { Remove-Item -LiteralPath (Join-Path $d "$n.lnk") -ErrorAction SilentlyContinue }`,
    create ? `  ${make}` : "",
    "}",
  ].join("\n");
  try {
    execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], {stdio: "ignore"});
    return true;
  }
  catch (err) {
    return false;
  }
}

// Removes our copy. Refuses any folder without our marker in it.
function removeCopy (dir) {
  if (!fs.existsSync(dir)) return;
  if (!fs.existsSync(path.join(dir, MARKER))) fail(`${dir} exists but wasn't made by Den Editor+, so it was left alone.`);
  try {
    fs.renameSync(dir, dir + ".old");
  }
  catch (err) {
    fail("Den Editor+ is still open. Close it and run this again.");
  }
  fs.rmdirSync(dir + ".old", {recursive: true});
}

function build () {
  const exe = path.join(OFFICIAL, "AJ Classic.exe");
  const asar = path.join(OFFICIAL, "resources", "app.asar");
  if (!fs.existsSync(exe) || !fs.existsSync(asar)) {
    fail(`Couldn't find the official AJ Classic app in ${OFFICIAL}.\nInstall it from https://classic.animaljam.com and run this again.`);
  }
  const pack = JSON.parse(fs.readFileSync(path.join(asar, "package.json"), "utf8"));
  say(`Found AJ Classic ${pack.version}.`);

  // Every edit is checked before anything is written.
  let index = fs.readFileSync(path.join(asar, "index.js"), "utf8");
  const anchor = "const config = require(\"./config.js\");";
  index = replaceOnce(index, anchor, anchor + "\n// Den Editor+\nrequire(\"./den-editor.js\").setup(config);", "index.js");
  let page = fs.readFileSync(path.join(asar, "gui", "index.html"), "utf8");
  const eol = page.includes("\r\n") ? "\r\n" : "\n";
  page = replaceOnce(page, "        appendFlashVars(flashVars);" + eol, [
    "        // Den Editor+: the local server hands the game our starter, which",
    "        // loads the normal game with the den editor in it.",
    "        if (globals.config.contentPort) {",
    "          const base = `http://${globals.config.contentHost}:${globals.config.contentPort}/`;",
    "          flashVars.den_stock_url = `${base}${flashVars.deploy_version}/ajclient.swf?v=${flashVars.build_version}`;",
    "          flashVars.clientURL = `${base}den/starter.swf?v=${flashVars.build_version}`;",
    "          flashVars.content = base;",
    "          flashVars.playerWallHost = `${base}wall`;",
    "          flashVars.mdUrl = `${base}game/`;",
    "        }",
    "        appendFlashVars(flashVars);",
    ""].join(eol), "gui/index.html");
  // Where the full screen / log out panel sits (see game-screen.js).
  const screen = require("./game-screen")(fs.readFileSync(path.join(asar, "gui", "components", "GameScreen.js"), "utf8"));
  if (!screen) unexpected("gui/components/GameScreen.js");

  const work = TARGET + ".building";
  if (fs.existsSync(work)) fs.rmdirSync(work, {recursive: true});
  say("Copying the app (about 200 MB)...");
  copyDir(OFFICIAL, work, name => name === "resources" || /^Uninstall /i.test(name));
  fs.mkdirSync(path.join(work, "resources"));
  for (const name of fs.readdirSync(path.join(OFFICIAL, "resources"))) {
    if (name === "app.asar" || name === "app-update.yml") continue;
    const a = path.join(OFFICIAL, "resources", name);
    if (fs.statSync(a).isDirectory()) copyDir(a, path.join(work, "resources", name));
    else fs.writeFileSync(path.join(work, "resources", name), fs.readFileSync(a));
  }
  // The app's code goes in as a plain folder (Electron loads resources/app
  // when there is no app.asar).
  const appDir = path.join(work, "resources", "app");
  copyDir(asar, appDir);
  fs.writeFileSync(path.join(appDir, "index.js"), index);
  fs.writeFileSync(path.join(appDir, "gui", "index.html"), page);
  fs.writeFileSync(path.join(appDir, "gui", "components", "GameScreen.js"), screen);
  fs.copyFileSync(path.join(HERE, "den-editor.js"), path.join(appDir, "den-editor.js"));
  fs.copyFileSync(path.join(HERE, "den-starter.swf"), path.join(appDir, "den-starter.swf"));
  fs.copyFileSync(path.join(HERE, "den-editor.ico"), path.join(appDir, "den-editor.ico"));
  process.noAsar = true;
  const st = fs.statSync(asar);
  process.noAsar = false;
  fs.writeFileSync(path.join(appDir, "den-editor.json"), JSON.stringify({
    builtAt: new Date().toISOString(),
    officialVersion: pack.version,
    officialAsar: asar,
    officialAsarSize: st.size,
    officialAsarMtime: Math.round(st.mtimeMs),
  }, null, 2));

  removeCopy(TARGET);
  fs.renameSync(work, TARGET);
  say(`Built: ${TARGET}`);
  say(shortcuts(true) ? `Shortcuts added: "${LINK}" on the Desktop and in the Start menu.` : "Couldn't add shortcuts. Start it from the folder above.");
  say("Your official AJ Classic app was not changed.");
}

function remove () {
  removeCopy(TARGET);
  shortcuts(false);
  if (fs.existsSync(DATA)) fs.rmdirSync(DATA, {recursive: true});
  say("Den Editor+ removed: the copy, its saved login and its shortcuts.");
  say("Your official AJ Classic app was not changed.");
}

if (process.argv.includes("--remove")) remove();
else build();
