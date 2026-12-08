"use strict";

const pkg = require("./package.json");

module.exports = {
  appId: "com.agenteda.desktop",
  productName: "Agent EDA",
  electronVersion: pkg.devDependencies.electron,
  directories: {
    output: "../apps/eda-desktop/dist",
  },
  files: [
    "electron/main.mjs",
    "electron/dashboard-backend.mjs",
    "package.json",
  ],
  extraResources: [
    {
      from: "../apps/eda-desktop/build/agent-payload",
      to: "agent-payload",
    },
  ],
  asar: true,
  artifactName: "Agent-EDA-${version}-${arch}.${ext}",
  win: {
    icon: "public/favicon.ico",
    target: ["nsis"],
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    shortcutName: "Agent EDA",
  },
};
