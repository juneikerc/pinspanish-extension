import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  minimum_chrome_version: "138",
  name: "Learn Spanish with YouTube Subtitles: PinSpanish Extension",
  short_name: "PinSpanish",
  description:
    "Learn Spanish on YouTube with interactive subtitles. Translate words or full lines on demand and save vocabulary locally.",
  version: "1.0.1",
  action: {
    default_popup: "popup.html",
    default_title: "Open PinSpanish",
    default_icon: {
      16: "icons/icon-16.png",
      32: "icons/icon-32.png",
      48: "icons/icon-48.png",
      128: "icons/icon-128.png",
    },
  },
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  options_ui: {
    page: "vocabulary.html",
    open_in_tab: true,
  },
  content_scripts: [
    {
      matches: ["https://www.youtube.com/*"],
      js: ["src/content/youtube-main.ts"],
      run_at: "document_start",
      world: "MAIN",
    },
    {
      matches: ["https://www.youtube.com/*"],
      js: ["src/content/index.tsx"],
      run_at: "document_idle",
    },
  ],
  icons: {
    16: "icons/icon-16.png",
    32: "icons/icon-32.png",
    48: "icons/icon-48.png",
    128: "icons/icon-128.png",
  },
  permissions: ["storage"],
  host_permissions: ["https://www.youtube.com/*"],
});
