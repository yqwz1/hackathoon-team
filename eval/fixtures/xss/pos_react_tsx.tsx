type P = { bio: string };
export const Bio = ({ bio }: P) => <div className="bio" dangerouslySetInnerHTML={{ __html: bio }} />; // EXPECT manaa.xss.react-dangerously-set-inner-html
