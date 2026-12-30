/**
 * Demo login for the front-end phase. Change them in .env.local:
 *   ADMIN_USERNAME=admin
 *   ADMIN_PASSWORD=admin
 * The account signs in as the first admin user in the demo data.
 */
export const adminCredentials = () => ({
  username: process.env.ADMIN_USERNAME || "admin",
  password: process.env.ADMIN_PASSWORD || "admin",
  userId: "u_omar",
});
