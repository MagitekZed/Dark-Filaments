// study/say.ts — the narrator's line on the trial page: rows, dark behind them and the wave of
// light as in ui/NarratorSurface.tsx, with the game's own stylesheet, but without React and the
// store. New here: a line may come in two breaths, the second in its own row a little later.

import { placeLine, type Around } from '../ui/linePlace';

/** As ui/narratorQueue.ts reckons them: the wave, how long a line stands, and until it can have been read once. */
const words = (t: string) => t.split(' ').length;
export const waveMs = (t: string) => 400 + 115 * words(t);
export const staysMs = (t: string) => Math.max(8000, 500 * words(t));
export const heardMs = (t: string) => 1000 + 260 * words(t);
const EDGE = 8.8;

export interface Fixed { /** Its middle, or its left edge if `lean` is 0, and the middle of its height, in pixels. */ x: number; y: number; lean?: number; widest: number; /** Each sentence begins a row. */ sentences?: boolean }
interface Row { text: string; width: number; breath: number; top: number }

export class Say {
  private readonly ruler = Object.assign(document.createElement('div'), { className: 'dfui-line dfui-ruler', ariaHidden: 'true' });
  private el: HTMLElement | null = null;
  private rows: Row[] = [];
  private width = 0; private em = 21; private lean = 0.5; private kind = ''; private breaths: readonly string[] = []; private widest: readonly number[] = []; private sentences = false;
  constructor() { document.body.append(this.ruler); }
  get text() { return this.el ? this.breaths.join(' ') : ''; }

  /** Set in at most this width. The browser evens out the rows only of short lines, so a long one is made narrower for
   *  as long as it needs no more rows: no word is left alone on the last. */
  private set(widest: number) {
    let best = this.broken(widest);
    const alone = (r: Row[]) => r[r.length - 1].width < 0.45 * Math.max(...r.map((x) => x.width)) && this.breaths.length === 1 && !this.sentences;
    for (let w = widest - 6; w > 0.62 * widest && alone(best.rows); w -= 6) { const next = this.broken(w); if (next.rows.length > best.rows.length) break; best = next; }
    return best;
  }
  private broken(widest: number) {
    const { ruler } = this, rows: Row[] = []; let top = 0;
    ruler.className = `dfui-line dfui-ruler ${this.kind}`; ruler.style.maxWidth = `${widest}px`;
    const em = parseFloat(getComputedStyle(ruler).fontSize);
    this.breaths.forEach((all, breath) => { for (const text of this.sentences ? all.split(/(?<=\.) /) : [all]) {
      ruler.replaceChildren(...text.split(' ').flatMap((w) => [Object.assign(document.createElement('span'), { textContent: w }), ' ']));
      let last = -Infinity, left = 0;
      for (const w of ruler.querySelectorAll('span')) {
        const b = w.getBoundingClientRect();
        if (b.top > last + 4) { rows.push({ text: '', width: 0, breath, top }); left = b.left; top += 1.35; }
        last = b.top; const row = rows[rows.length - 1]; row.text += (row.text && ' ') + w.textContent; row.width = b.right - left;
      } }
      top += 0.35; // a breath between them
    });
    return { rows, em, width: Math.max(...rows.map((r) => r.width)), height: (top - 0.35) * em };
  }

  /** `where`: a fixed place, or what is around it for the game's own way of placing. */
  begin(breaths: readonly string[], kind: string, where: Fixed | { widths: number[]; around: Around }): void {
    this.end(); this.breaths = breaths; this.kind = kind; this.el = Object.assign(document.createElement('div'), { className: `dfui-line ${kind}`, ariaHidden: 'true' });
    document.body.append(this.el); this.place(where); this.breath(0);
  }
  place(where: Fixed | { widths: number[]; around: Around }): void {
    if (!this.el) return;
    this.sentences = 'sentences' in where && !!where.sentences;
    this.widest = 'around' in where ? where.widths : [where.widest];
    const shapes = this.widest.map((w) => this.set(w)); let shape = shapes[0], x: number, y: number;
    if ('around' in where) ({ shape, x, y, lean: this.lean } = placeLine(shapes, where.around));
    else { this.lean = where.lean ?? 0.5; x = where.x - shape.width * this.lean; y = where.y - shape.height / 2; x = Math.min(Math.max(12, x), innerWidth - shape.width - 12); }
    const again = this.rows.length > 0, shown = new Set([...this.el.children].map((c) => +(c as HTMLElement).dataset.breath!));
    this.rows = shape.rows; this.width = shape.width; this.em = shape.em;
    Object.assign(this.el.style, { width: `${shape.width}px`, height: `${shape.height}px`, transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)` });
    if (again) { this.el.replaceChildren(); for (const b of shown) this.breath(b, true); }
  }
  /** The next part of it comes, in its own wave of light. `there`: it is there already. */
  breath(which: number, there = false): void {
    if (!this.el) return;
    const rows = this.rows.filter((r) => r.breath === which), speed = (rows.reduce((s, r) => s + r.width, 0) + EDGE * this.em) / waveMs(this.breaths[which]); let after = 0;
    const timed = rows.map((r) => { const t = { r, after, takes: (r.width + EDGE * this.em) / speed }; after += r.width / speed; return t; });
    for (const dark of [' dfui-line-dark', '']) for (const { r, after: a, takes } of timed) {
      const row = document.createElement('div'), sweep = document.createElement('div'), text = document.createElement('span');
      row.className = 'dfui-line-row'; row.dataset.breath = String(which); sweep.className = 'dfui-line-sweep' + dark; text.textContent = r.text;
      row.style.zIndex = dark ? '0' : '1'; // the dark of a later breath not over the letters of the first
      row.style.transform = `translate(${(this.width - r.width) * this.lean}px, ${r.top}em)`; row.style.setProperty('--after', `${there ? -9999 : a}ms`); row.style.setProperty('--takes', `${takes}ms`);
      sweep.append(text); row.append(sweep); this.el.append(row);
    }
  }
  leave(ms: number): void {
    const el = this.el; if (!el) return; this.el = null; this.rows = [];
    const { opacity, transform } = getComputedStyle(el);
    el.animate([{ opacity, transform }, { opacity: 0, transform }], { duration: ms, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
  }
  end(): void { this.el?.remove(); this.el = null; this.rows = []; }
}
