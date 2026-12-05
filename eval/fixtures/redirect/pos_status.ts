export function go(req: any, res: any) {
  res.redirect(302, req.body.url); // EXPECT manaa.open-redirect.request-input
}
