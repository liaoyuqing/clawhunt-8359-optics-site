/** 图表图例与对比胶囊使用的短标签（与膜系 slug 一一对应）。 */
export const FILM_SHORT: Record<string, string> = {
  "bbar-vis": "BBAR-VIS",
  "bbar-nir": "BBAR-NIR",
  "bbar-uv": "BBAR-UV",
  "dual-band-ar": "Dual-Band AR",
  "hrf-532": "HRF-532",
  "hrf-1064": "HRF-1064",
  "shortpass-500": "SP-500",
  "longpass-650": "LP-650",
  "bandpass-850": "BP-850",
  "bbar-sapphire": "BBAR-Sapphire",
  "uv-bandpass-340": "BP-340",
  "bbar-nir-sapphire": "BBAR-NIR-Sapphire",
};

/** 膜系家族 → 色板键（用于卡片家族标签与详情页标签）。 */
export const FAMILY_TONE: Record<string, string> = {
  增透膜: "teal",
  高反膜: "amber",
  截止滤光片: "violet",
  带通滤光片: "blue",
};
