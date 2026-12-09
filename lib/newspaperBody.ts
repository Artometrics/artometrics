/** Opening drop cap for the first paragraph of newspaper article HTML. */
export function newspaperBodyHtml(html: string): string {
  return html.replace(
    /^(\s*)<p(\s[^>]*)?>(\s*)([A-Za-z])/i,
    (_, lead, attrs = "", space, letter) =>
      `${lead}<p class="ksm-nfp-lede"${attrs}>${space}<span class="ksm-nfp-dropcap" aria-hidden="true">${letter}</span>`,
  );
}