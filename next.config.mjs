/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pdfkit"],
  // The heavy interactive modules (Argus, Pyrgos, Gargantua, etc.) live in /public
  // as self-contained static apps and are linked to directly from the portal.
  async redirects() {
    return [
      {
        source: "/mentor.html",
        destination: "/",
        permanent: false,
      },
      // Mentor OS merged into the Instructor Console Mentor tab
      // (2026-12-17): standalone routes + separate login retired.
      {
        source: "/mentor-os",
        destination: "/",
        permanent: false,
      },
      {
        source: "/mentor-os/:path*",
        destination: "/",
        permanent: false,
      },
      {
        source: "/login",
        destination: "/appointments/login",
        permanent: false,
      },
      {
        source: "/coordinator",
        destination: "/appointments/coordinator",
        permanent: false,
      },
      {
        source: "/coordinator/:path*",
        destination: "/appointments/coordinator/:path*",
        permanent: false,
      },
      {
        source: "/book",
        destination: "/appointments/book",
        permanent: false,
      },
      {
        source: "/book/:path*",
        destination: "/appointments/book/:path*",
        permanent: false,
      },
      {
        source: "/appointment-status",
        destination: "/appointments/appointment-status",
        permanent: false,
      },
      {
        source: "/appointment-status/:path*",
        destination: "/appointments/appointment-status/:path*",
        permanent: false,
      },
      {
        source: "/faculty-calendar/:path*",
        destination: "/appointments/faculty-calendar/:path*",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
