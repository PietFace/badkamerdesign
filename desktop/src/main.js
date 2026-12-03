// Electron main process for the BadkamerSchets Windows app.
// The UI is the same React app as the web version, built into ../renderer by
// `bun run build:desktop`. Designs and the catalogue live in the window's
// localStorage; the Bestand menu makes and restores JSON back-ups of it.
const { app, BrowserWindow, Menu, dialog, shell } = require("electron");
const { autoUpdater } = require("electron-updater");
const fs = require("node:fs");
const path = require("node:path");

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: "BadkamerSchets",
    backgroundColor: "#f7f6f3",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, "..", "renderer", "desktop.html"));

  // Links such as BadkamerXXL product pages open in the normal web browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (/^https?:/i.test(url)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });
}

const today = () => new Date().toISOString().slice(0, 10);

async function makeBackup() {
  if (!win) return;
  const data = await win.webContents.executeJavaScript(
    "JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))",
  );
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: "Back-up maken",
    defaultPath: path.join(app.getPath("documents"), `BadkamerSchets-backup-${today()}.json`),
    filters: [{ name: "BadkamerSchets back-up", extensions: ["json"] }],
  });
  if (canceled || !filePath) return;
  const payload = { app: "BadkamerSchets", version: 1, created: new Date().toISOString(), data: JSON.parse(data) };
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 1), "utf8");
  await dialog.showMessageBox(win, { type: "info", message: "Back-up opgeslagen", detail: filePath });
}

async function restoreBackup() {
  if (!win) return;
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: "Back-up terugzetten",
    filters: [{ name: "BadkamerSchets back-up", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (canceled || !filePaths[0]) return;
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(filePaths[0], "utf8"));
    if (payload.app !== "BadkamerSchets" || typeof payload.data !== "object") throw new Error();
  } catch {
    await dialog.showMessageBox(win, { type: "error", message: "Dit is geen geldige BadkamerSchets back-up." });
    return;
  }
  const { response } = await dialog.showMessageBox(win, {
    type: "warning",
    buttons: ["Terugzetten", "Annuleren"],
    defaultId: 1,
    cancelId: 1,
    message: "Back-up terugzetten?",
    detail: "Alle huidige ontwerpen en de catalogus worden vervangen door de inhoud van de back-up.",
  });
  if (response !== 0) return;
  await win.webContents.executeJavaScript(
    `(() => { const d = ${JSON.stringify(payload.data)}; localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); })()`,
  );
  win.reload();
}

// ---------------------------------------------------------------- updates
// New versions are published as GitHub releases of PietFace/badkamerdesign.
// The app downloads them in the background and asks to restart; designs are
// kept because they live in the user's app data, not in the program folder.
let manualCheck = false;
let updateTimer = null;

function setupUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("update-downloaded", async (info) => {
    const { response } = await dialog.showMessageBox(win, {
      type: "info",
      buttons: ["Nu herstarten", "Later"],
      defaultId: 0,
      cancelId: 1,
      message: `Nieuwe versie ${info.version} van BadkamerSchets is klaar`,
      detail: "Herstart om de nieuwe versie te gebruiken. Kies je 'Later', dan wordt hij geïnstalleerd zodra je het programma afsluit.",
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  autoUpdater.on("update-not-available", () => {
    if (manualCheck)
      void dialog.showMessageBox(win, { type: "info", message: `Je gebruikt de nieuwste versie (${app.getVersion()}).` });
    manualCheck = false;
  });
  autoUpdater.on("update-available", (info) => {
    if (manualCheck)
      void dialog.showMessageBox(win, {
        type: "info",
        message: `Versie ${info.version} wordt gedownload`,
        detail: "Je krijgt een melding zodra hij klaar is om te installeren.",
      });
    manualCheck = false;
  });
  autoUpdater.on("error", (err) => {
    if (manualCheck)
      void dialog.showMessageBox(win, {
        type: "warning",
        message: "Controleren op updates is niet gelukt",
        detail: "Controleer de internetverbinding en probeer het later opnieuw.",
      });
    manualCheck = false;
    console.error("update error", err);
  });
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(check, 5000);
  updateTimer = setInterval(check, 4 * 60 * 60 * 1000);
}

function checkForUpdatesNow() {
  if (!app.isPackaged) {
    void dialog.showMessageBox(win, { type: "info", message: "Updates werken alleen in de geïnstalleerde versie." });
    return;
  }
  manualCheck = true;
  autoUpdater.checkForUpdates().catch(() => {});
}

function buildMenu() {
  const template = [
    {
      label: "Bestand",
      submenu: [
        { label: "Back-up maken…", accelerator: "CmdOrCtrl+B", click: () => void makeBackup() },
        { label: "Back-up terugzetten…", click: () => void restoreBackup() },
        { type: "separator" },
        { label: "Afsluiten", role: "quit" },
      ],
    },
    {
      label: "Bewerken",
      submenu: [
        { label: "Knippen", role: "cut" },
        { label: "Kopiëren", role: "copy" },
        { label: "Plakken", role: "paste" },
        { label: "Alles selecteren", role: "selectAll" },
      ],
    },
    {
      label: "Beeld",
      submenu: [
        { label: "Opnieuw laden", role: "reload" },
        { label: "Volledig scherm", role: "togglefullscreen" },
        { type: "separator" },
        { label: "Inzoomen", role: "zoomIn" },
        { label: "Uitzoomen", role: "zoomOut" },
        { label: "Normale grootte", role: "resetZoom" },
        { type: "separator" },
        { label: "Ontwikkelaarshulpmiddelen", role: "toggleDevTools" },
      ],
    },
    {
      label: "Help",
      submenu: [
        { label: "Controleren op updates…", click: () => checkForUpdatesNow() },
        { type: "separator" },
        {
          label: `Over BadkamerSchets ${app.getVersion()}`,
          click: () =>
            void dialog.showMessageBox(win, {
              type: "info",
              message: `BadkamerSchets ${app.getVersion()}`,
              detail: "Snel een badkamer schetsen: plattegrond, 3D en prijsindicatie.\nOntwerpen worden lokaal op deze pc opgeslagen; maak regelmatig een back-up via Bestand.",
            }),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    setupUpdates();
  });
  app.on("window-all-closed", () => {
    if (updateTimer) clearInterval(updateTimer);
    app.quit();
  });
}
