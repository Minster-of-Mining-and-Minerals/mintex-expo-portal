import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      {
        source: "/:locale/issues",
        destination: "/:locale/complaints",
        permanent: false,
      },
      {
        source: "/:locale/issues/:path*",
        destination: "/:locale/complaints/:path*",
        permanent: false,
      },
      {
        source: "/:locale/settings/issue-priorities",
        destination: "/:locale/settings/complaint-priorities",
        permanent: false,
      },
      {
        source: "/:locale/settings/issue-priorities/:path*",
        destination: "/:locale/settings/complaint-priorities/:path*",
        permanent: false,
      },
      {
        source: "/:locale/settings/issue-categories",
        destination: "/:locale/settings/complaint-categories",
        permanent: false,
      },
      {
        source: "/:locale/settings/issue-categories/:path*",
        destination: "/:locale/settings/complaint-categories/:path*",
        permanent: false,
      },
      {
        source: "/:locale/settings/issue-reporting-guidelines",
        destination: "/:locale/settings/complaint-reporting-guidelines",
        permanent: false,
      },
      {
        source: "/:locale/settings/issue-reporting-guidelines/:path*",
        destination: "/:locale/settings/complaint-reporting-guidelines/:path*",
        permanent: false,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
