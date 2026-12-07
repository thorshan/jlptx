import path from "node:path";
import { pathToFileURL } from "node:url";

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};

let cachedApp;

export default async function handler(req, res) {
  if (!cachedApp) {
    const appPath = path.join(process.cwd(), "dist-server", "app.js");
    const mod = await import(/* webpackIgnore: true */ pathToFileURL(appPath).href);
    cachedApp = mod.default?.default || mod.default;
  }
  return cachedApp(req, res);
}
