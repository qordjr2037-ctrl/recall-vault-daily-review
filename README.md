# Recall Vault Daily Review

> **Offline Readwise & Anki alternative for Obsidian** — SM-2 spaced repetition flashcards from your `==highlights==`, Kindle notes, and reading quotes (no manual card writing).
> **Instant 5-sec free web demo:** [Highlight → Topic Map & Study Quiz](https://qordjr2037-ctrl.github.io/workflow-playbooks/recall-vault/?utm_source=obsidian) · [Try 1 Free Pro Synthesis Pack](https://4eok.185.8.106.224.sslip.io/h/M118?utm_source=obsidian)

Reread what you highlighted, a few passages a day, before you forget it.

The plugin collects the passages you marked in your notes and brings them back as short review cards in the right sidebar. Each card links back to the note it came from. Press **Got it** and the card comes back after 1, 3, 8 days and longer; press **Again** and it returns tomorrow.

## What becomes a card

- Any `==highlighted==` passage in any note (can be turned off).
- Block quotes in notes inside one folder you choose (default `Highlights`). Drop a Markdown export from a read-later app or the Recall Vault browser clipper there and every quote becomes a card. Callouts (`> [!note]`) are skipped.

Passages shorter than 12 characters are ignored (adjustable).

## Use

1. Click the layers icon in the left ribbon, or run the command **Open daily review**.
2. Read the card. Press **Got it**, **Again** or **Skip today**.
3. Click the note path under a card to open the source note.

Run **Rescan vault for highlights** after adding many notes. Cards per day defaults to 20.

## Privacy

Everything stays in your vault. The plugin makes no network requests, has no account and collects no data. Review state is saved in the plugin's own `data.json`. A card is matched to its text, so editing a highlight starts that card over.

## Free Companion Web Tool & Recall Vault Pro (Optional)

- **Free browser tool (no login, runs offline):** [Obsidian Highlight → Topic Map & Study Quiz](https://qordjr2037-ctrl.github.io/workflow-playbooks/recall-vault/) — paste your `==highlights==` or `> quotes` to generate topic clusters and active-recall Q&A cards instantly.
- **Recall Vault Pro (1 free pack, then $8/mo):** Turn a batch of vault highlights into a full AI topic map, spaced-repetition quiz deck, and 1-page synthesis → [Try 1 free pack](https://4eok.185.8.106.224.sslip.io/h/M118?utm_source=obsidian).

## Related, optional

The free **Recall Vault** browser extension saves highlights from web pages and exports them as Markdown for the quote folder above (Firefox add-on under review).
Recall Vault Pro is a separate paid web service that turns a set of highlights into a topic map, question cards and a one-page summary: https://4eok.185.8.106.224.sslip.io/h/M118?utm_source=obsidian. This plugin works fully without it and never shows ads.

## Install manually

Copy `main.js`, `manifest.json` and `styles.css` from the latest release into `<vault>/.obsidian/plugins/recall-vault-daily-review/` and enable the plugin under Community plugins.

## License

MIT
