/* ==========================================================================
   WORTH REPAIRING — division registry (mockup)
   In the real site: data/divisions.json + an Eleventy partial for the cover.
   Load before paper.js so the page is built before it is paginated.
   ========================================================================== */
window.FF = (() => {
  const DIVISIONS = {
    rmd: {
      code: "RMD", name: "Reconstructive Maintenance Division", nameLines: ["Reconstructive", "Maintenance Division"],
      mandate: "Repair, upkeep, and the return of tired equipment to serviceable condition.",
      status: "Active", est: "2026", factor: 1.05,
      docs: [
        ["RMD-SR-0007", "Bench Grinder: Bearing Replacement & Rewire", "Service Report", "2026.10.30", "indie-entry.html"],
        ["RMD-SR-0006", "Workbench Vise: Jaw Replacement", "Service Report", "2026.08.14"],
        ["RMD-TN-0005", "Penetrating Oils, Ranked", "Technical Note", "2026.06.02"],
      ],
    },
    amr: {
      code: "AMR", name: "Applied Matter Research", nameLines: ["Applied Matter", "Research"],
      mandate: "Heat, hammer, and the deliberate rearrangement of metal.",
      status: "Active", est: "2026", factor: 1.15,
      docs: [
        ["AMR-SR-0004", "Restoration of a Mid-Century London-Pattern Anvil", "Service Report", "2026.12.03", "report.html"],
        ["AMR-DM-0005", "Spark Field", "Interactive Demo", "2026.11.26", "demo.html"],
        ["AMR-TN-0003", "Notes on Forge Scale and Its Many Colours", "Technical Note", "2026.07.21"],
        ["AMR-FR-0002", "First Forge Weld, Mostly Successful", "Field Report", "2026.05.10"],
        ["AMR-TN-0001", "Coal vs. Propane: An Unfair Comparison", "Technical Note", "2026.03.22"],
      ],
    },
    sfd: {
      code: "SFD", name: "Synthetic Folklore Division", nameLines: ["Synthetic Folklore", "Division"],
      mandate: "Official communiqués from places that do not exist. The Bureau thanks you for your continued belief.",
      status: "Dormant", est: "2026", factor: 0.95,
      script: ["Folklore", "Bulletins"], strip: "The Synthetic Folklore Division · Bureau of Records",
      docs: [["SFD-PB-0001", "Bulletin No. 1: The Lighthouse Ministry Reminds You", "Public Bulletin", "2026.09.12"]],
    },
    tnr: {
      code: "TNR", name: "Tactile Novelty Research", nameLines: ["Tactile Novelty", "Research"],
      mandate: "Small objects, made by hand, for reasons still under investigation.",
      status: "Reactivated", est: "2025", factor: 0.85,
      docs: [
        ["TNR-FR-0003", "Felted Desk Creatures, Production Batch 3", "Field Report", "2026.09.22"],
        ["TNR-FR-0002", "Paper Automata, Batch 2", "Field Report", "2025.11.02"],
        ["TNR-TN-0001", "On Making Small Things", "Technical Note", "2025.10.09"],
      ],
    },
    rcd: {
      code: "RCD", name: "Residual Calibration Division", nameLines: ["Residual Calibration", "Division"],
      mandate: "Periodic recalibration of the operator. Readings may drift.",
      status: "Active", est: "2026", factor: 0.6, inkLight: true,
      docs: [
        ["RCD-TN-0002", "On Keeping Tools You No Longer Use", "Technical Note", "2026.11.18"],
        ["RCD-TN-0001", "Recalibration Procedure, Annual", "Technical Note", "2026.01.01"],
      ],
    },
  };

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const pad = (n) => String(n).padStart(2, "0");

  return { DIVISIONS, esc, pad };
})();
