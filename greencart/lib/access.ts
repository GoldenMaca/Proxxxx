export function shouldRequireAuthentication(pathname: string, configured: boolean) {
  return configured && (
    pathname === "/businesses"
    || pathname.startsWith("/businesses/")
    || pathname === "/dashboard"
    || pathname.startsWith("/dashboard/")
  );
}
