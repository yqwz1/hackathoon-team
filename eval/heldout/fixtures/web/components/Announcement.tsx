export default function Announcement({ html }: { html: string }) {
  return <aside className="note" dangerouslySetInnerHTML={{ __html: html }} />; // EXPECT manaa.xss.react-dangerously-set-inner-html
}
