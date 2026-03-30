import axios from 'axios';
import { Redis } from '@upstash/redis';

const CACHE_TTL_SECONDS = 30;
const env = globalThis.process?.env || {};
const CMC_API_KEY = env.CMC_PRO_API_KEY || '080e6578200c4f7ca5514ac83ab4d13b';
let redisClient = null;

const getWindowBucket = (timestampMs) => Math.floor(timestampMs / (CACHE_TTL_SECONDS * 1000));

const getStableSnapshotBucket = (timestampMs) => {
  // different data depending on millisecond-level request timing.
  const previousWindowTime = timestampMs - (CACHE_TTL_SECONDS * 1000);
  return Math.max(0, getWindowBucket(previousWindowTime));
};

const sleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

const getRedisClient = () => {
  if (redisClient) {
    return redisClient;
  }

  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  redisClient = new Redis({ url, token });
  return redisClient;
};

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // Disable caching completely
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { start = 1, limit = 25, convert = 'USD', ids } = req.query;

  // Determine if fetching by IDs or by pagination
  const isFetchingByIds = !!ids;
  const redis = getRedisClient();
  const normalizedIds = isFetchingByIds
    ? String(ids)
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
        .sort((a, b) => Number(a) - Number(b))
        .join(',')
    : '';

  // Create cache key based on request parameters
  const now = Date.now();
  const snapshotBucket = getStableSnapshotBucket(now);
  const cacheKey = isFetchingByIds
    ? `crypto:ids:${normalizedIds}:${convert}:w:${snapshotBucket}`
    : `crypto:list:${start}:${limit}:${convert}:w:${snapshotBucket}`;
  const lockKey = `${cacheKey}:lock`;

  res.setHeader('X-Sync-Mode', 'stable-bucket');
  res.setHeader('X-Snapshot-Bucket', String(snapshotBucket));
  res.setHeader('X-Server-Time', String(now));

  // Check shared Redis cache first.
  if (redis) {
    try {
      const cached = await redis.get(cacheKey);

      if (cached && cached.data) {
        const ageInSeconds = Math.round((now - (cached.cachedAt || now)) / 1000);
        console.log(`✓ Redis cache HIT for ${cacheKey} (age: ${ageInSeconds}s)`);
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-Age', String(Math.max(0, ageInSeconds)));
        res.setHeader('X-Data-Snapshot-Time', String(cached.cachedAt || now));
        res.status(200).json(cached.data);
        return;
      }
    } catch (redisReadError) {
      console.error('Redis read error:', redisReadError.message);
    }
  } else {
    res.setHeader('X-Cache', 'BYPASS');
    res.setHeader('X-Cache-Reason', 'missing-redis-env');
  }

  // Avoid request stampede at bucket rollover: allow one fetcher, others wait briefly.
  if (redis) {
    try {
      const lockAcquired = await redis.set(lockKey, '1', { nx: true, ex: 5 });

      if (!lockAcquired) {
        for (let attempt = 0; attempt < 4; attempt += 1) {
          await sleep(120);
          const waitingCached = await redis.get(cacheKey);

          if (waitingCached && waitingCached.data) {
            const ageInSeconds = Math.round((Date.now() - (waitingCached.cachedAt || Date.now())) / 1000);
            res.setHeader('X-Cache', 'HIT');
            res.setHeader('X-Cache-Age', String(Math.max(0, ageInSeconds)));
            res.setHeader('X-Data-Snapshot-Time', String(waitingCached.cachedAt || Date.now()));
            res.status(200).json(waitingCached.data);
            return;
          }
        }
      }
    } catch (lockError) {
      console.error('Redis lock error:', lockError.message);
    }
  }

  console.log(`✗ Cache MISS for ${cacheKey} - fetching from API`);

  try {
    let response;
    
    if (isFetchingByIds) {
      // Fetch specific cryptocurrencies by IDs
      response = await axios.get(
        'https://pro-api.coinmarketcap.com/v2/cryptocurrency/quotes/latest',
        {
          headers: {
            'X-CMC_PRO_API_KEY': CMC_API_KEY
          },
          params: {
            id: normalizedIds,
            convert: convert
          }
        }
      );
    } else {
      // Fetch paginated list
      response = await axios.get(
        'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest',
        {
          headers: {
            'X-CMC_PRO_API_KEY': CMC_API_KEY
          },
          params: {
            start: parseInt(start),
            limit: parseInt(limit),
            convert: convert
          }
        }
      );
    }

    // Store in shared Redis cache (30s TTL) for cross-device consistency.
    if (redis) {
      try {
        await redis.set(
          cacheKey,
          {
            data: response.data,
            cachedAt: now,
            snapshotBucket
          },
          { ex: CACHE_TTL_SECONDS + 5 }
        );
      } catch (redisWriteError) {
        console.error('Redis write error:', redisWriteError.message);
      } finally {
        try {
          await redis.del(lockKey);
        } catch {
          // lock key is short-lived; safe to ignore cleanup errors
        }
      }
    }

    console.log(`✓ Data cached for ${cacheKey}`);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Data-Snapshot-Time', String(now));
    res.status(200).json(response.data);
  } catch (error) {
    console.error('API Error:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: error.message,
      details: error.response?.data
    });
  }
}
