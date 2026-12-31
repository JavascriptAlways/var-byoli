import type { NextRequest } from "next/server";
import { exchangeCredentials } from "@/lib/server/credentials";

export function POST(request: NextRequest) {
  return exchangeCredentials(request, "auth/register");
}
