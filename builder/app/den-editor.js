"use strict";
// Den Editor+ hook for the copy of the AJ Classic app. Loaded from the copy's
// index.js right after config.js. Runs on the app's own Electron 11 (Node 12).
//
// - Own data folder, so the copy never shares the official app's login or
//   settings. Auto-update off (the official updater would install over the
//   official app, not this copy).
// - A small local server serves den-starter.swf and passes every other game
//   request through to AJ's servers. The starter loads AJ's untouched game
//   and puts our den editor in first.
// - The game server only accepts game files from *.akamaized.net, so the
//   local server gets a name there that points at this PC (inside this app
//   only, nothing outside is changed).
// - Tells you to rebuild when the official app has updated.
const {app, dialog} = require("electron");
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const HOST = "den-editor-local.akamaized.net";
const STARTER = path.join(__dirname, "den-starter.swf");
const BUILD_INFO = path.join(__dirname, "den-editor.json");

const route = url => {
  if (url.startsWith("/wall")) return "prod-wall.animaljam.com";
  if (url.startsWith("/game/")) return "jammercentral.animaljam.com";
  return "ajcontent.akamaized.net";
};

const DROP = ["host", "connection", "origin", "referer"];

let logFile = null;
const log = line => {
  if (logFile) fs.appendFile(logFile, `${new Date().toISOString()} ${line}\n`, () => {});
};

function startServer (config) {
  const server = http.createServer((req, res) => {
    const url = req.url;
    if (url.startsWith("/den/starter.swf")) {
      res.writeHead(200, {"Content-Type": "application/x-shockwave-flash", "Cache-Control": "no-store"});
      fs.createReadStream(STARTER).pipe(res);
      return;
    }
    const host = route(url);
    const headers = {};
    for (const k of Object.keys(req.headers)) if (!DROP.includes(k)) headers[k] = req.headers[k];
    headers.host = host;
    headers.referer = "https://desktop.animaljam.com/gameClient/game/index.html";
    const up = https.request({host, path: url, method: req.method, headers}, upRes => {
      res.writeHead(upRes.statusCode, upRes.headers);
      upRes.pipe(res);
    });
    up.on("error", err => {
      log(`request failed: ${host}${url.slice(0, 120)} ${err.message}`);
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(up);
  });
  server.listen(0, "127.0.0.1", () => {
    config.contentPort = server.address().port;
  });
}

// The official app changed since this copy was built?
function checkOfficial () {
  try {
    const info = JSON.parse(fs.readFileSync(BUILD_INFO, "utf8"));
    process.noAsar = true; // stat the archive file, not the folder Electron shows
    const now = fs.statSync(info.officialAsar);
    if (now.size === info.officialAsarSize && Math.round(now.mtimeMs) === info.officialAsarMtime) return;
  }
  catch (err) {
    // Official app moved or uninstalled: say the same thing.
  }
  finally {
    process.noAsar = false;
  }
  dialog.showMessageBox({
    type: "info",
    title: "Den Editor+",
    message: "The official AJ Classic app has updated.",
    detail: "Run \"Build Den Editor+\" again to update this copy. You can keep playing in the meantime.",
  });
}

module.exports.setup = config => {
  app.setPath("userData", path.join(app.getPath("appData"), "AJ Classic Den Editor+"));
  logFile = path.join(app.getPath("userData"), "den-editor-log.txt");
  config.noUpdater = true;
  config.contentHost = HOST;
  app.commandLine.appendSwitch("host-resolver-rules", `MAP ${HOST} 127.0.0.1`);
  // The Den Editor+ icon on the window and taskbar.
  app.on("browser-window-created", (event, win) => win.setIcon(path.join(__dirname, "den-editor.ico")));
  // The game page is https and our local server is plain http. Allow that in
  // the game view only.
  app.on("web-contents-created", (event, contents) => {
    contents.on("will-attach-webview", (e, prefs) => {
      prefs.allowRunningInsecureContent = true;
    });
    contents.on("console-message", (e, level, message) => {
      if (message.indexOf("[flash den starter]") === 0) log(message);
    });
  });
  startServer(config);
  app.whenReady().then(checkOfficial);
};
