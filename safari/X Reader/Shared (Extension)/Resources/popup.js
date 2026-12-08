const api = typeof browser !== "undefined" ? browser : chrome;

const DEFAULTS = { enabled: true, hideComposer: true, hideTabs: false, hidePromos: true, quietMetrics: false, focusMode: true, hideAvatars: false, hideBadges: false, hideMedia: false, fadeMedia: false, width: 680 };
const toggles = ["enabled", "hideComposer", "hideTabs", "hidePromos", "quietMetrics", "focusMode", "hideAvatars", "hideBadges", "hideMedia", "fadeMedia"];
const $ = (id) => document.getElementById(id);

function render(s) {
  for (const k of toggles) $(k).checked = !!s[k];
  $("width").value = s.width;
  $("widthVal").textContent = `${s.width}px`;
  $("opts").classList.toggle("disabled", !s.enabled);
  // Hiding media wins over fading it, so the fade switch rests while media is hidden.
  $("fadeMedia").closest(".row").classList.toggle("off", !!s.hideMedia);
}

api.storage.sync.get(DEFAULTS).then(render);

for (const k of toggles) {
  $(k).addEventListener("change", async (e) => {
    await api.storage.sync.set({ [k]: e.target.checked });
    render(await api.storage.sync.get(DEFAULTS));
  });
}

$("width").addEventListener("input", (e) => {
  $("widthVal").textContent = `${e.target.value}px`;
  api.storage.sync.set({ width: Number(e.target.value) });
});
