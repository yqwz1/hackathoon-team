export default function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*"); // EXPECT manaa.cors.wildcard-origin
  res.json({ ok: true });
}
