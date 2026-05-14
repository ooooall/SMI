import { mkdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const iconDir = "public/icons";
const splashDir = "public/splash";

if (!existsSync(iconDir)) mkdirSync(iconDir, { recursive: true });
if (!existsSync(splashDir)) mkdirSync(splashDir, { recursive: true });

execSync(
  "npx pwa-asset-generator public/icons/source-icon.svg public/icons --icon-only --favicon --padding '12%' --background '#0b0f19'",
  { stdio: "inherit" }
);

execSync(
  "npx pwa-asset-generator public/icons/source-icon.svg public/splash --splash-only --background '#0b0f19' --path-override '/splash'",
  { stdio: "inherit" }
);
