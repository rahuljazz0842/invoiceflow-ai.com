import type { AppIcon } from "@/src/components/icons";

export function iconColors(icon: AppIcon, dark = false) {
  const name = icon.displayName || "Icon";
  const palettes = [
    ["#087F72", "#58E1C5", "#DDF7F0", "#153E37"],
    ["#315ED4", "#8BB2FF", "#E8EEFF", "#203353"],
    ["#8044C6", "#C8A1FF", "#F1E7FF", "#3A2850"],
    ["#B85C0A", "#FFC276", "#FFF0DC", "#49341D"],
    ["#C33171", "#FF92C1", "#FFE5EF", "#4B2639"],
  ];
  const index = /House|Home|Check|Shield|Wallet/.test(name)
    ? 0
    : /File|Receipt|Search|Download/.test(name)
      ? 1
      : /User|Contact|Grid|Settings|Sliders/.test(name)
        ? 2
        : /Chart|Clock|Bell|Calendar|Sun/.test(name)
          ? 3
          : Array.from(name).reduce(
              (sum, char) => sum + char.charCodeAt(0),
              0,
            ) % palettes.length;
  const palette = palettes[index];
  return {
    foreground: palette[dark ? 1 : 0],
    background: palette[dark ? 3 : 2],
  };
}
