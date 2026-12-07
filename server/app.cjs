// CJS entrypoint shim for Vercel runtime.
// Vercel may load the function as CommonJS; this bridges to the ESM app build.
module.exports = async function handler(req, res) {
  const mod = await import("./dist/app.js");
  const app = mod.default;
  return app(req, res);
};
