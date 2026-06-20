import { NextResponse } from "next/server";
import { clearAuthCookies } from "../../../lib/auth";

export async function GET() {
  const response = NextResponse.redirect("http://localhost:3000/");
  clearAuthCookies(response);
  return response;
}
