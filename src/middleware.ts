import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/transactions/:path*",
    "/import/:path*",
    "/budgets/:path*",
    "/analytics/:path*",
    "/settings/:path*",
  ],
};
