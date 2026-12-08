// X Reader background: handles the keyboard shortcut.
const api = typeof browser !== "undefined" ? browser : chrome;

api.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-calm") return;
  const { enabled = true } = await api.storage.sync.get("enabled");
  await api.storage.sync.set({ enabled: !enabled });
});
