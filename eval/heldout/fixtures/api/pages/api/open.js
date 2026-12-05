export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*"); // EXPECT manaa.cors.wildcard-origin
  res.status(200).end();
}
