/** Renders a page template generated from the approved design (see lib/design/pages). */
export default function Html({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
