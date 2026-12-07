import path from "node:path";
import { pathToFileURL } from "node:url";

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};

export default async function handler(req, res) {
  const appPath = path.join(process.cwd(), "dist-server", "app.js");
  const mod = await import(/* webpackIgnore: true */ pathToFileURL(appPath).href);
  const app = mod.default?.default || mod.default;
  return app(req, res);
}
