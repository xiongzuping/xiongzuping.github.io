/* Use the displayed publication data. No API requests or second bibliography to maintain. */
(() => {
  const dialog = document.getElementById('cite-dialog');
  if (!dialog?.showModal) return;
  const list = document.getElementById('publications');
  const preview = document.getElementById('cite-preview');
  const formats = [...dialog.querySelectorAll('[data-format]')];
  const copy = document.getElementById('cite-copy');
  const copyDOI = document.getElementById('cite-doi');
  const download = document.getElementById('cite-download');
  const message = document.getElementById('cite-message');
  const exportButton = document.getElementById('export-papers');
  const search = document.getElementById('find-paper');
  const template = document.getElementById('cite-action');
  const papers = [...list.querySelectorAll('article.paper')];

  const clean = value => value.replace(/\s+/g, ' ').trim();
  function readAuthor(display) {
    const names = clean(display.replace(/[†‡*]/g, '')).split(' ');
    const family = names.pop();
    const initials = names.map(word => word.split('-').map(s => s[0] + '.').join('-')).join(' ');
    return {full:family + ', ' + names.join(' '), short:family + ', ' + initials, family};
  }

  function readPaper(paper) {
    const title = clean(paper.querySelector('.paper-title').textContent);
    const authors = clean(paper.querySelector('.paper-authors').textContent)
      .replace(/\.$/, '').split(';').filter(s => s.trim()).map(readAuthor);
    const source = paper.querySelector('.paper-meta > span:first-child');
    const journal = source.querySelector('b')?.textContent.trim() || '';
    const details = clean(source.textContent).slice(journal.length)
      .replace(/\s*·\s*Front Cover|\s*\(VIP\)/gi, '').trim();
    const year = details.match(/^(?:19|20)\d\d\b/)?.[0];
    const note = /in press/i.test(details) ? 'In press' :
      /advance article/i.test(details) ? 'Advance article' : '';
    // Year, volume (issue), page range or article number. Some online-first
    // papers have only an e-locator, and some have no year or journal yet.
    const [, second = '', third = ''] = details.split(/\s*,\s*/);
    const vol = second.match(/^(\d+)(?:\s*\((\d+)\))?$/);
    const locator = third || (!vol && !note ? second : '');
    const pages = locator.replace(/[-–—]/g, '–');
    const url = paper.querySelector('a.doi')?.href || '';
    const doi = url.match(/^https?:\/\/(?:dx\.)?doi\.org\/(10\.\d+\/.+)$/i)?.[1] || '';
    const suffix = doi.split('/').pop() || title.split(' ').slice(0,3).join('');
    const key = (authors[0].family + (year || 'InPress') + '-' + suffix).replace(/[^a-z0-9-]/gi, '');
    return {authors, title, journal, year, volume:vol?.[1], issue:vol?.[2], pages, note, doi, url, key};
  }

  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  function reference(p) {
    const line = element('p', p.authors.map(a => a.short).join('; ') + ' ' + p.title);
    if (!/[.?!]$/.test(p.title)) line.append('.');
    if (p.journal) line.append(' ', element('i', p.journal));
    if (p.year) line.append(' ', element('b', p.year));
    if (p.volume) line.append(', ', element('i', p.volume));
    if (p.issue) line.append(' (' + p.issue + ')');
    if (p.pages) line.append(', ' + p.pages);
    if (p.note) line.append(', ' + p.note.toLowerCase());
    if (!line.textContent.endsWith('.')) line.append('.');
    if (p.doi) {
      const link = element('a', p.url);
      link.href = p.url;
      link.target = '_blank';
      link.rel = 'noopener';
      line.append(' ', link);
    }
    return line;
  }

  function tex(s) {
    return s.replace(/[&%$#_{}]/g, '\\$&').replace(/[–—]/g, '--')
      .replace(/π/g, '$\\pi$').replace(/α/g, '$\\alpha$').replace(/ü/g, '{\\"u}');
  }

  function bibtex(p) {
    const fields = [
      ['author', p.authors.map(a => tex(a.full)).join(' and ')],
      ['title', '{' + tex(p.title) + '}'],
      ['journal', tex(p.journal)], ['year', p.year], ['volume', p.volume],
      ['number', p.issue], ['pages', tex(p.pages)], ['note', p.note],
      ['doi', p.doi], ['url', p.url]
    ];
    const lines = fields.filter(([,value]) => value).map(([name,value]) => '  ' + name + ' = {' + value + '}');
    return '@' + (p.journal ? 'article' : 'misc') + '{' + p.key + ',\n' + lines.join(',\n') + '\n}';
  }

  function ris(p) {
    const [first,last] = p.pages.split('–');
    const fields = [
      ['TY', p.journal ? 'JOUR' : 'GEN'], ['TI', p.title],
      ...p.authors.map(a => ['AU', a.full]), ['JO', p.journal], ['PY', p.year],
      ['VL', p.volume], ['IS', p.issue], ['SP', first], ['EP', last],
      ['N1', p.note], ['DO', p.doi], ['UR', p.url]
    ];
    return fields.filter(([,value]) => value).map(([name,value]) => name + '  - ' + value).join('\r\n') + '\r\nER  -';
  }

  const types = {
    text:{extension:'txt', mime:'text/plain', hint:'Formatted reference', label:'citation'},
    bib:{extension:'bib', mime:'application/x-bibtex', hint:'For LaTeX and Overleaf', label:'BibTeX'},
    ris:{extension:'ris', mime:'application/x-research-info-systems', hint:'For Zotero, EndNote and Mendeley', label:'RIS'}
  };
  let records, format, output, filename, timer;
  function resetMessage() {
    clearTimeout(timer);
    delete message.dataset.feedback;
    message.textContent = format === 'text' && records.length > 1
      ? records.length + ' formatted references' : types[format].hint;
  }

  function render(next) {
    format = next;
    for (const button of formats) button.setAttribute('aria-pressed', String(button.dataset.format === format));
    if (format === 'text') {
      const lines = records.map(reference);
      output = lines.map(line => line.textContent).join('\n\n');
      preview.replaceChildren(...lines);
    } else {
      output = records.map(format === 'bib' ? bibtex : ris).join(format === 'bib' ? '\n\n' : '\r\n\r\n');
      preview.replaceChildren(element('pre', output));
    }
    preview.scrollTop = 0;
    const type = types[format];
    download.querySelector('span').textContent = 'Download .' + type.extension;
    copy.querySelector('span').textContent = records.length > 1 ? 'Copy all' : 'Copy ' + type.label;
    resetMessage();
  }

  function openCitations(selection, batch) {
    if (!selection.length) return;
    records = selection.map(readPaper);
    filename = records.length === 1 ? records[0].key : 'Zuping-Xiong-' + records.length + '-references';
    document.getElementById('cite-heading').textContent = records.length === 1
      ? 'Cite this paper' : 'Export ' + records.length + ' references';
    copyDOI.hidden = records.length !== 1 || !records[0].doi;
    render(batch ? 'ris' : 'text');
    dialog.showModal();
    dialog.scrollTop = 0;
    formats.find(button => button.dataset.format === format).focus({preventScroll:true});
  }

  function feedback(text) {
    clearTimeout(timer);
    message.dataset.feedback = '';
    message.textContent = text;
    timer = setTimeout(resetMessage, 2600);
  }

  async function copyContent(doiOnly) {
    const value = doiOnly ? records[0].doi : output;
    const rich = !doiOnly && format === 'text';
    const current = output;
    const stillHere = () => dialog.open && current === output;
    try {
      if (rich && window.ClipboardItem && navigator.clipboard?.write) {
        // Word processors can keep the journal italics. Plain text is always available.
        const item = new ClipboardItem({
          'text/plain': new Blob([value], {type:'text/plain'}),
          'text/html': new Blob([preview.innerHTML], {type:'text/html'})
        });
        await navigator.clipboard.write([item]).catch(() => navigator.clipboard.writeText(value));
      } else {
        await navigator.clipboard.writeText(value);
      }
      if (stillHere()) feedback(doiOnly ? 'DOI copied' : 'Copied to clipboard');
    } catch {
      // On restricted browsers, leave exactly the requested content selected.
      if (!stillHere()) return;
      if (doiOnly) {
        render('text');
        const link = preview.querySelector('a');
        const range = document.createRange();
        range.selectNodeContents(link);
        range.setStart(link.firstChild, link.textContent.length - value.length);
        const selected = window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
      } else {
        preview.focus();
        window.getSelection().selectAllChildren(preview);
      }
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* manual copy */ }
      if (copied) {
        window.getSelection().removeAllRanges();
        feedback(doiOnly ? 'DOI copied' : 'Copied to clipboard');
      } else {
        clearTimeout(timer);
        message.textContent = 'Text selected. Use Copy on your device.';
      }
    }
  }

  download.addEventListener('click', () => {
    const type = types[format];
    const blob = new Blob([output, format === 'ris' ? '\r\n' : '\n'], {type:type.mime + ';charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename + '.' + type.extension;
    dialog.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  copy.addEventListener('click', () => copyContent(false));
  copyDOI.addEventListener('click', () => copyContent(true));
  for (const button of formats) button.addEventListener('click', () => render(button.dataset.format));
  document.getElementById('cite-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => clearTimeout(timer));

  // Run after publications.js has indexed the original text for search.
  for (const paper of papers) {
    const meta = paper.querySelector('.paper-meta');
    const actions = document.createElement('span');
    actions.className = 'paper-actions';
    const doi = meta.querySelector('a.doi');
    if (doi) actions.append(doi);
    const button = template.content.firstElementChild.cloneNode(true);
    button.setAttribute('aria-label', 'Cite ' + paper.querySelector('.paper-title').textContent.trim());
    button.addEventListener('click', () => openCitations([paper], false));
    actions.append(button);
    meta.append(actions);
  }

  // The search spans both tabs. Without a query the export explicitly covers all years.
  const results = () => papers.filter(paper => !paper.hidden);
  function updateExport() {
    const count = results().length;
    exportButton.hidden = !count;
    exportButton.querySelector('span').textContent = search.value.trim()
      ? 'Export ' + count + (count === 1 ? ' result' : ' results') : 'Export all ' + count;
  }
  exportButton.addEventListener('click', () => openCitations(results(), true));
  search.addEventListener('input', updateExport);
  updateExport();
})();
