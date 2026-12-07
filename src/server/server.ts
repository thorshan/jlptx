import dotenv from "dotenv";
dotenv.config();
dotenv.config({ path: ".env.server" });

import app from "./app.js";

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`[SYSTEM] : Local Server running on port ${PORT}`);
  });
}
