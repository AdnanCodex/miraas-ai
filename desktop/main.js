const { app, BrowserWindow, session, dialog, shell } = require("electron");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 620,
    autoHideMenuBar: true,
    backgroundColor: "#0b0f0e",
    title: "Miraas AI",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  // Fully offline: load embedded app files, never a remote URL.
  win.loadFile(path.join(__dirname, "app", "index.html"));
  // External links (e.g. quran.com evidence) open in system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http")) shell.openExternal(url);
    return { action: "deny" };
  });
  return win;
}

app.whenReady().then(() => {
  // PDF report download: native Save dialog, works offline.
  session.defaultSession.on("will-download", (event, item) => {
    const name = item.getFilename() || "Miraas_AI_Report.pdf";
    const choice = dialog.showSaveDialogSync({
      title: "Save PDF report",
      defaultPath: path.join(app.getPath("downloads"), name),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (choice) item.setSavePath(choice);
    else item.cancel();
  });
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
