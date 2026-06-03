process.env.DATABASE_URL = 'mysql://root:1234@localhost:3306/task_manager_db';
import { db as prisma } from '../src/lib/db';
import bcrypt from 'bcrypt';

async function main() {
  const email = 'admin@example.com';
  const password = 'adminpassword';
  const name = 'Admin User';

  // Check if admin exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    console.log(`Admin user with email ${email} already exists.`);
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  console.log('Admin user created successfully!');
  console.log('---');
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}`);
  console.log('---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
