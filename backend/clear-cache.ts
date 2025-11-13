import { db } from './src/db';

async function clearCache() {
  // Clear all trending cache
  const deleted = await db.trendingCache.deleteMany({
    where: {
      cacheType: 'topics'
    }
  });
  
  console.log(`Cleared ${deleted.count} cache entries`);
  
  await db.$disconnect();
}

clearCache().catch(console.error);
