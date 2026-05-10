import { db, usersTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function main() {
  const users = [
    { name: "dhaval", email: "dhaval@gmail.com", rawPassword: "admin@123", role: "ADMIN" },
    { name: "aakash", email: "aakash@gmail.com", rawPassword: "user@123", role: "USER" },
  ];

  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.rawPassword, 12);
    
    const existingUser = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, u.email),
    });

    if (existingUser) {
      // Update existing user password and role just in case
      await db.update(usersTable)
        .set({ passwordHash: passwordHash, role: u.role, name: u.name })
        .where(eq(usersTable.email, u.email));
      console.log(`Updated user: ${u.name} (${u.email})`);
    } else {
      // Insert new user
      await db.insert(usersTable).values({
        name: u.name,
        email: u.email,
        passwordHash: passwordHash,
        role: u.role,
      });
      console.log(`Created user: ${u.name} (${u.email})`);
    }
    
    console.log(`Password set to: ${u.rawPassword}`);
    console.log("-------------------");
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed users:", err);
  process.exit(1);
});
