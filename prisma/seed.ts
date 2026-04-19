import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const rounds = 10;
  await prisma.comment.deleteMany();
  await prisma.article.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      login: 'seed_admin',
      password: await bcrypt.hash('seedadmin1', rounds),
      role: 'admin',
    },
  });
  const editor = await prisma.user.create({
    data: {
      login: 'seed_editor',
      password: await bcrypt.hash('seededitor1', rounds),
      role: 'editor',
    },
  });

  const catTech = await prisma.category.create({
    data: { name: 'Tech', description: 'Technology' },
  });
  const catLife = await prisma.category.create({
    data: { name: 'Life', description: 'Lifestyle' },
  });
  const catNews = await prisma.category.create({
    data: { name: 'News', description: 'News' },
  });

  const tagNames = ['nestjs', 'prisma', 'docker', 'typescript', 'postgres'];

  const a1 = await prisma.article.create({
    data: {
      title: 'Draft in Tech',
      content: 'Draft body',
      status: 'draft',
      authorId: editor.id,
      categoryId: catTech.id,
      tags: {
        connectOrCreate: [
          { where: { name: 'nestjs' }, create: { name: 'nestjs' } },
          { where: { name: 'typescript' }, create: { name: 'typescript' } },
        ],
      },
    },
  });

  await prisma.article.create({
    data: {
      title: 'Published guide',
      content: 'Full guide',
      status: 'published',
      authorId: editor.id,
      categoryId: catTech.id,
      tags: {
        connectOrCreate: [
          { where: { name: 'prisma' }, create: { name: 'prisma' } },
          { where: { name: 'postgres' }, create: { name: 'postgres' } },
        ],
      },
    },
  });

  await prisma.article.create({
    data: {
      title: 'Archived piece',
      content: 'Old',
      status: 'archived',
      authorId: admin.id,
      categoryId: catLife.id,
      tags: {
        connectOrCreate: [{ where: { name: 'docker' }, create: { name: 'docker' } }],
      },
    },
  });

  await prisma.article.create({
    data: {
      title: 'News flash',
      content: 'Breaking',
      status: 'published',
      authorId: admin.id,
      categoryId: catNews.id,
      tags: {
        connectOrCreate: [
          { where: { name: 'typescript' }, create: { name: 'typescript' } },
          { where: { name: 'nestjs' }, create: { name: 'nestjs' } },
        ],
      },
    },
  });

  await prisma.article.create({
    data: {
      title: 'No category draft',
      content: 'Orphan draft',
      status: 'draft',
      authorId: editor.id,
      tags: {
        connectOrCreate: tagNames.map((name) => ({
          where: { name },
          create: { name },
        })),
      },
    },
  });

  await prisma.comment.create({
    data: {
      content: 'First comment',
      articleId: a1.id,
      authorId: admin.id,
    },
  });
  await prisma.comment.create({
    data: {
      content: 'Second comment',
      articleId: a1.id,
      authorId: editor.id,
    },
  });
  await prisma.comment.create({
    data: {
      content: 'Third comment',
      articleId: a1.id,
      authorId: null,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
