export function Comment({ c }) {
  return <section dangerouslySetInnerHTML={{ __html: c.html }} />; // EXPECT manaa.xss.react-dangerously-set-inner-html
}
