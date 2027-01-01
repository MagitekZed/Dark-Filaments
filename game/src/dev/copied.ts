// dev/copied.ts — copies a line that stands on the screen, for the owner to send back. Where the page may not use the clipboard the older
// way sometimes works, and the line can be selected by hand. Dev-only.

export async function copied(line: string, shown: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(line);
    return true;
  } catch {
    window.getSelection()?.selectAllChildren(shown);
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}
