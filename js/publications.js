/* Build the search index from the same records used for citations. */
(() => {
  const list = document.getElementById("publications");
  const filters = document.getElementById("paper-filters");
  const search = document.getElementById("find-paper");
  const year = document.getElementById("paper-year");
  const feedback = document.getElementById("matches");
  const clear = document.getElementById("clear-papers");
  const compact = document.getElementById("paper-view");
  const scopes = [...filters.querySelectorAll("[data-scope]")];
  const groups = [];
  // Keep the abbreviated citation style while accepting full journal titles.
  const journals = {
    "Nat. Chem.": "Nature Chemistry",
    "J. Am. Chem. Soc.": "Journal of the American Chemical Society JACS",
    "Nat. Commun.": "Nature Communications",
    "Chem. Soc. Rev.": "Chemical Society Reviews",
    "Chem. Asian J.": "Chemistry An Asian Journal",
    "Chem. Sci.": "Chemical Science",
    "CCS Chem.": "CCS Chemistry",
    "Chem. Mater.": "Chemistry of Materials",
    "ACS Appl. Mater. Interfaces": "ACS Applied Materials Interfaces",
    "Mater. Today Bio": "Materials Today Bio",
    "Adv. Healthcare Mater.": "Advanced Healthcare Materials",
    "Polym. Chem.": "Polymer Chemistry",
    "Sci. China Chem.": "Science China Chemistry",
    "Angew. Chem. Int. Ed.": "Angewandte Chemie International Edition",
    "Adv. Funct. Mater.": "Advanced Functional Materials",
    "Nat. Rev. Chem.": "Nature Reviews Chemistry",
    "ACS Materials Lett.": "ACS Materials Letters",
    "J. Mater. Chem. A": "Journal of Materials Chemistry A",
    "Nat. Photonics": "Nature Photonics",
    "Mater. Horiz.": "Materials Horizons",
    "Chem. Eng. J.": "Chemical Engineering Journal",
    "Biosens. Bioelectron.": "Biosensors and Bioelectronics",
    "Anal. Chem.": "Analytical Chemistry",
    "Org. Chem. Front.": "Organic Chemistry Frontiers",
    "Photonics Res.": "Photonics Research",
    "Chem. Commun.": "Chemical Communications",
    "J. Mater. Chem. C": "Journal of Materials Chemistry C",
    "Adv. Opt. Mater.": "Advanced Optical Materials"
  };
  const normalize = text => text.normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[‐‑‒–—−]/g, "-").toLowerCase();
  const journalKeys = new Map();
  for (const [short, full] of Object.entries(journals)) {
    journalKeys.set(normalize(short), short);
    journalKeys.set(normalize(full), short);
  }
  journalKeys.set("journal of the american chemical society", "J. Am. Chem. Soc.");
  journalKeys.set("jacs", "J. Am. Chem. Soc.");
  let total = 0;
  let scope = "all";

  for (const heading of list.querySelectorAll(".pub-year")) {
    const label = heading.querySelector("b").textContent.trim();
    const rows = [];
    if (/^\d{4}$/.test(label)) year.add(new Option(label, label));
    for (let paper = heading.nextElementSibling; paper?.matches(".paper"); paper = paper.nextElementSibling) {
      const meta = paper.querySelector(".paper-meta");
      const doi = meta.querySelector(".doi")?.href || "";
      const journal = meta.querySelector("b")?.textContent.trim();
      const text = normalize([journals[journal], paper.querySelector(".paper-title").textContent,
        paper.querySelector(".paper-authors").textContent, meta.firstElementChild.textContent, doi].join(" "));
      const tags = new Set(["all"]);
      for (const tag of meta.querySelectorAll(".tag")) {
        for (const name of ["first", "corr", "star"]) if (tag.classList.contains(name)) tags.add(name);
      }
      if (/in press/i.test(meta.firstElementChild.textContent)) tags.add("press");
      rows.push({paper, journal, text, tags});
    }
    total += rows.length;
    groups.push({heading, label, rows});
    const back = document.createElement("a");
    back.href = "#paper-filters";
    back.textContent = "Filters ↑";
    heading.append(back);
  }
  for (const label of document.querySelectorAll("[data-publication-total]")) {
    label.textContent = String(total);
  }

  function filterPapers() {
    const query = normalize(search.value.trim());
    const exactJournal = journalKeys.get(query);
    const terms = query.split(/\s+/).filter(term => term !== "&");
    let count = 0;
    for (const {heading, label, rows} of groups) {
      let visible = 0;
      for (const {paper, journal, text, tags} of rows) {
        const match = exactJournal ? journal === exactJournal : terms.every(term => text.includes(term));
        paper.hidden = (year.value !== "" && label !== year.value) || !tags.has(scope) || !match;
        if (!paper.hidden) visible++;
      }
      heading.hidden = visible === 0;
      if (label === "In press") heading.querySelector("b").textContent = scope === "press" ? "Year pending" : label;
      heading.querySelector("span").textContent = visible === 1 ? "1 paper" : visible + " papers";
      count += visible;
    }
    for (const button of scopes) button.setAttribute("aria-pressed", String(button.dataset.scope === scope));
    clear.hidden = !query && !year.value && scope === "all";
    feedback.textContent = count ? (clear.hidden ? total + " publications" : count + " of " + total + " publications") : "No matching papers";
    list.dispatchEvent(new Event("paperschange"));
  }
  function resetFilters() {
    year.value = "";
    search.value = "";
    scope = "all";
    filterPapers();
  }
  for (const button of scopes) button.addEventListener("click", () => {
    scope = button.dataset.scope;
    filterPapers();
  });
  compact.addEventListener("click", () => {
    compact.setAttribute("aria-pressed", String(list.classList.toggle("compact")));
  });
  clear.addEventListener("click", () => {
    resetFilters();
    search.focus({ preventScroll: true });
  });
  search.addEventListener("input", filterPapers);
  year.addEventListener("change", filterPapers);
  filters.hidden = false;
  filterPapers();

  function revealPaper(id) {
    const paper = document.getElementById(id);
    if (!paper?.matches("#publications article.paper")) return;
    if (paper.hidden) resetFilters();
    paper.scrollIntoView({ behavior: "instant", block: "start" });
  }
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      revealPaper(link.hash.slice(1));
    }
  });
  window.addEventListener("hashchange", () => revealPaper(location.hash.slice(1)));
  // The initial fragment can be positioned before media above it has a size.
  const initialHash = location.hash;
  if (initialHash) {
    revealPaper(initialHash.slice(1));
    window.addEventListener("load", () => {
      if (location.hash === initialHash) revealPaper(initialHash.slice(1));
    }, { once: true });
  }
})();
