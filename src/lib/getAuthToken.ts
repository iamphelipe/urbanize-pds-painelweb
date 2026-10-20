import { cookies } from "next/headers";

import { ACCESS_TOKEN_COOKIE_NAME } from "@/lib/authCookies";

export async function getAuthToken() {
  const cookieStore = await cookies();

  return cookieStore.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
}