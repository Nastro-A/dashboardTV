import { app, BrowserWindow, ipcMain, shell, session } from "electron"
import { ElectronBlocker } from "@ghostery/adblocker-electron"
import { fileURLToPath } from "url"
import { dirname, join } from "path"
import { spawn } from "child_process"
import { readFile, writeFile, copyFile } from "fs/promises"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

function createInitialWindow() {
    const window = new BrowserWindow({
        width: 800,
        height: 600,
        fullscreen: true,
        webPreferences: {
            preload: join(__dirname, 'preload.cjs')
        }
    })
    window.loadFile("index.html")

    window.webContents.setWindowOpenHandler(({ url }) => {
        window.loadURL(url)
        return { action: "deny" }
    })

}

function createAppWindow(width = 800, height = 600, url, fullscreen = false) {
    const window = new BrowserWindow({
        width: width,
        height: height,
        fullscreen: fullscreen,
        webPreferences: {
            preload: join(__dirname, "child-preload.cjs")
        }
    })
    window.loadURL(url)
    window.webContents.setWindowOpenHandler(({ url }) => {
        window.loadURL(url)
        return { action: "deny" }
    })

    if (fullscreen) {
        window.webContents.on("did-finish-load", () => {
            window.webContents.insertCSS(`
        #__launcher-top-zone {
          position: fixed; top: 0; left: 0; right: 0; height: 14px;
          z-index: 2147483647;
        }
        #__launcher-close-btn {
          position: fixed; top: -48px; left: 50%; transform: translateX(-50%);
          z-index: 2147483647;
          padding: 8px 20px; border-radius: 0 0 12px 12px;
          background: rgba(15, 23, 42, 0.92); color: #f8fafc;
          border: 1px solid rgba(255, 255, 255, 0.18); border-top: none;
          font: 600 14px/1.2 sans-serif; cursor: pointer;
          transition: top 160ms ease;
        }
        #__launcher-top-zone:hover + #__launcher-close-btn,
        #__launcher-close-btn:hover {
          top: 0;
        }
      `)
            window.webContents.executeJavaScript(`
        if (!document.getElementById("__launcher-close-btn")) {
          const zone = document.createElement("div");
          zone.id = "__launcher-top-zone";
          const btn = document.createElement("button");
          btn.id = "__launcher-close-btn";
          btn.textContent = "✕ Close";
          btn.onclick = () => window.appAPI.close();
          document.body.append(zone, btn);
        }
      `)
        })
    }
}
function launchItem(item) {
    const { url, mode, command, fullscreen, width, height } = item
    console.log(item)
    switch (mode) {
        case "command":
            //spawn("notify-send", [command])
            spawn(`${command}`)
            break;

        case "external":
            //spawn("notify-send", [url])
            shell.openExternal(`${url}`)
            break;

        case "window":
            //spawn("notify-send", [`${url}, ${fullscreen}, ${width}, ${height}`])
            createAppWindow(width, height, `${url}`, fullscreen)
            break;

        default:
            console.log("ERROR: Mode selected not valid!")
            break;
    }
}

async function readItems() {
    const userConfigPath = join(app.getPath("userData"), 'launcher.json')
    try {
        const items = await readFile(userConfigPath)
        return JSON.parse(items)
    } catch (error) {
        const launcherFile = join(__dirname, 'launcher.json')
        await copyFile(launcherFile, userConfigPath)
        return JSON.parse(await readFile(userConfigPath))
    }
}

let blocker = null

async function initAdblocker() {
    const cachePath = join(app.getPath("userData"), "adblocker-engine.bin")
    blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch, {
        path: cachePath,
        read: readFile,
        write: writeFile
    })

    blocker.enableBlockingInSession(session.defaultSession)
}

try {
    app.whenReady().then(async () => {
        await initAdblocker()
        if (process.platform === "linux") {
            ipcMain.handle('powerOff', () => {
                spawn("systemctl", ["poweroff"])
                //spawn("notify-send", ["poweroff"])
            })
        }
        if (process.platform === "win32"){
            ipcMain.handle('powerOff', () => {
                spawn("shutdown", ["/s", "/t", "0"])
            })
        }
        ipcMain.handle('readItems', readItems)
        ipcMain.handle('launchItem', (_event, item) => {
            launchItem(item)
        })
        ipcMain.on("close", (event) => {
            BrowserWindow.fromWebContents(event.sender)?.close()
        })
        createInitialWindow()
    })
} catch (error) {
    console.error(error)
}

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createInitialWindow()
    }
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})