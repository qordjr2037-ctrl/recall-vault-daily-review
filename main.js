'use strict';

const { Plugin, ItemView, Notice, PluginSettingTab, Setting, TFile } = require('obsidian');

const VIEW_TYPE = 'recall-vault-review';
const DAY = 86400000;

const DEFAULT_SETTINGS = {
  dailyLimit: 20,
  includeMarks: true,
  quoteFolder: 'Highlights',
  minLength: 12
};

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

function extractHighlights(text, opts) {
  const out = [];
  const seen = new Set();
  const push = (t) => {
    const clean = t.replace(/\s+/g, ' ').trim();
    if (clean.length < opts.minLength || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
  if (opts.marks) {
    const re = /==([^=\n][^\n]*?)==/g;
    let m;
    while ((m = re.exec(body)) !== null) push(m[1]);
  }
  if (opts.quotes) {
    let buf = [];
    for (const line of body.split('\n')) {
      const q = /^>\s?(.*)$/.exec(line);
      if (q && !/^\[!/.test(q[1])) {
        buf.push(q[1]);
      } else if (buf.length) {
        push(buf.join(' '));
        buf = [];
      }
    }
    if (buf.length) push(buf.join(' '));
  }
  return out;
}

function grade(card, good, now) {
  if (good) {
    card.reps += 1;
    card.interval = card.reps === 1 ? 1 : card.reps === 2 ? 3 : Math.round(card.interval * card.ease);
    card.ease = Math.min(3, card.ease + 0.05);
  } else {
    card.reps = 0;
    card.interval = 1;
    card.ease = Math.max(1.3, card.ease - 0.2);
  }
  card.due = now + card.interval * DAY;
  return card;
}

class ReviewView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.current = null;
  }

  getViewType() {
    return VIEW_TYPE;
  }

  getDisplayText() {
    return 'Daily review';
  }

  getIcon() {
    return 'layers';
  }

  async onOpen() {
    await this.plugin.scan();
    this.render();
  }

  async onClose() {
    this.current = null;
  }

  render() {
    const root = this.contentEl;
    root.empty();
    root.addClass('rv-review');
    const due = this.plugin.dueCards();
    const head = root.createDiv({ cls: 'rv-head' });
    head.createSpan({ text: due.length + ' due today' });
    head.createSpan({ cls: 'rv-muted', text: this.plugin.highlightCount + ' highlights' });
    this.current = due[0] || null;
    if (!this.current) {
      root.createEl('p', { cls: 'rv-muted', text: 'Nothing due. New highlights come up the day after they are found, then after 1, 3, 8 days and so on.' });
      const again = root.createEl('button', { text: 'Rescan vault' });
      this.registerDomEvent(again, 'click', async () => {
        await this.plugin.scan();
        this.render();
      });
      return;
    }
    const card = root.createDiv({ cls: 'rv-card' });
    card.createEl('blockquote', { text: this.current.text });
    const src = card.createEl('a', { cls: 'rv-source', text: this.current.path });
    this.registerDomEvent(src, 'click', (evt) => {
      evt.preventDefault();
      this.plugin.openSource(this.current);
    });
    const row = root.createDiv({ cls: 'rv-buttons' });
    const good = row.createEl('button', { cls: 'mod-cta', text: 'Got it' });
    const fail = row.createEl('button', { text: 'Again' });
    const skip = row.createEl('button', { text: 'Skip today' });
    this.registerDomEvent(good, 'click', () => this.answer('good'));
    this.registerDomEvent(fail, 'click', () => this.answer('again'));
    this.registerDomEvent(skip, 'click', () => this.answer('skip'));
  }

  async answer(kind) {
    if (!this.current) return;
    await this.plugin.answer(this.current.id, kind);
    this.render();
  }
}

class RecallSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName('Cards per day')
      .setDesc('Most cards shown in one day.')
      .addText((t) => t.setValue(String(this.plugin.settings.dailyLimit)).onChange(async (v) => {
        const n = parseInt(v, 10);
        if (n > 0 && n < 1000) {
          this.plugin.settings.dailyLimit = n;
          await this.plugin.saveAll();
        }
      }));
    new Setting(containerEl)
      .setName('Use ==highlighted== text')
      .setDesc('Every ==marked== passage in any note becomes a card.')
      .addToggle((t) => t.setValue(this.plugin.settings.includeMarks).onChange(async (v) => {
        this.plugin.settings.includeMarks = v;
        await this.plugin.saveAll();
      }));
    new Setting(containerEl)
      .setName('Quote folder')
      .setDesc('Block quotes in notes inside this folder also become cards, for example a Markdown export from the Recall Vault browser clipper. Leave empty to skip.')
      .addText((t) => t.setValue(this.plugin.settings.quoteFolder).onChange(async (v) => {
        this.plugin.settings.quoteFolder = v.trim().replace(/\/+$/, '');
        await this.plugin.saveAll();
      }));
    new Setting(containerEl)
      .setName('Shortest highlight')
      .setDesc('Highlights shorter than this many characters are ignored.')
      .addText((t) => t.setValue(String(this.plugin.settings.minLength)).onChange(async (v) => {
        const n = parseInt(v, 10);
        if (n >= 0 && n < 500) {
          this.plugin.settings.minLength = n;
          await this.plugin.saveAll();
        }
      }));
  }
}

module.exports = class RecallVaultPlugin extends Plugin {
  async onload() {
    const data = (await this.loadData()) || {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
    this.cards = data.cards || {};
    this.highlightCount = 0;
    this.live = [];
    this.registerView(VIEW_TYPE, (leaf) => new ReviewView(leaf, this));
    this.addRibbonIcon('layers', 'Open daily review', () => this.activate());
    this.addCommand({ id: 'open-review', name: 'Open daily review', callback: () => this.activate() });
    this.addCommand({
      id: 'rescan',
      name: 'Rescan vault for highlights',
      callback: async () => {
        await this.scan();
        new Notice(this.highlightCount + ' highlights, ' + this.dueCards().length + ' due');
        this.refreshViews();
      }
    });
    this.addSettingTab(new RecallSettingTab(this.app, this));
  }

  async saveAll() {
    await this.saveData({ settings: this.settings, cards: this.cards });
  }

  async scan() {
    const now = Date.now();
    const files = this.app.vault.getMarkdownFiles();
    const folder = this.settings.quoteFolder;
    const live = [];
    for (const file of files) {
      const inQuoteFolder = folder !== '' && (file.path === folder || file.path.startsWith(folder + '/'));
      if (!this.settings.includeMarks && !inQuoteFolder) continue;
      const text = await this.app.vault.cachedRead(file);
      const found = extractHighlights(text, { marks: this.settings.includeMarks, quotes: inQuoteFolder, minLength: this.settings.minLength });
      for (const t of found) {
        const id = hash(t);
        if (!this.cards[id]) {
          this.cards[id] = { due: now + DAY, interval: 1, ease: 2.5, reps: 0, seen: 0 };
        }
        live.push({ id, text: t, path: file.path });
      }
    }
    this.live = live;
    this.highlightCount = live.length;
    await this.saveAll();
  }

  dueCards() {
    const now = Date.now();
    const today = new Date().toDateString();
    const doneToday = Object.values(this.cards).filter((c) => c.last && new Date(c.last).toDateString() === today).length;
    const left = Math.max(0, this.settings.dailyLimit - doneToday);
    return this.live
      .filter((c) => this.cards[c.id] && this.cards[c.id].due <= now)
      .sort((a, b) => this.cards[a.id].due - this.cards[b.id].due)
      .slice(0, left);
  }

  async answer(id, kind) {
    const card = this.cards[id];
    if (!card) return;
    const now = Date.now();
    if (kind === 'skip') {
      card.due = now + DAY;
    } else {
      grade(card, kind === 'good', now);
      card.last = now;
    }
    await this.saveAll();
  }

  async openSource(c) {
    const file = this.app.vault.getAbstractFileByPath(c.path);
    if (file instanceof TFile) {
      await this.app.workspace.getLeaf(false).openFile(file);
    }
  }

  refreshViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view instanceof ReviewView) leaf.view.render();
    }
  }

  async activate() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
  }
};

module.exports.extractHighlights = extractHighlights;
module.exports.grade = grade;
