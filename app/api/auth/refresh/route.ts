import { refreshAccessToken } from "../../../lib/auth";

export async function GET(req: Request) {
  const { response } = await refreshAccessToken(req);
  return response;
}
