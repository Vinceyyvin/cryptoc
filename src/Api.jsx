import axios from "axios";
import { useState, useEffect, useRef } from "react";
import { ITEMS_PER_PAGE } from "../Controllers/constants";

const REFRESH_INTERVAL = 30 * 1000; // Refresh every 30 seconds
const REQUEST_TIMEOUT = 8000; // 8 second timeout

const getDelayToNextBoundary = () => {
  const now = Date.now();
  return REFRESH_INTERVAL - (now % REFRESH_INTERVAL);
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCryptoData = (currency = 'USD', currentPage = 1) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastFetch, setLastFetch] = useState(() => Date.now());
  
  const fetchDataRef = useRef(null);

  // Update fetch function - this runs on every render to capture latest props
  useEffect(() => {
    fetchDataRef.current = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);

      // Calculate start position for current page
      const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;

      // Always route through backend for shared, consistent snapshots across devices.
      const response = await axios.get('/api/crypto', {
        params: {
          start: start,
          limit: ITEMS_PER_PAGE,
          convert: currency,
          _t: Date.now() // Cache buster
        },
        timeout: REQUEST_TIMEOUT,
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });

      const formattedData = response.data.data.map((coin) => ({
        rank: coin.cmc_rank,
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol,
        price: coin.quote[currency].price,
        change: coin.quote[currency].percent_change_24h,
        marketCap: coin.quote[currency].market_cap,
        icon: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
        // Volume data
        volume_24h: coin.quote[currency].volume_24h,
        volume_24h_reported: coin.quote[currency].volume_24h_reported,
        volume_7d: coin.quote[currency].volume_7d,
        volume_7d_reported: coin.quote[currency].volume_7d_reported,
        volume_30d: coin.quote[currency].volume_30d,
        volume_30d_reported: coin.quote[currency].volume_30d_reported,
        volume_change_24h: coin.quote[currency].volume_change_24h,
        // Percent changes
        percent_change_1h: coin.quote[currency].percent_change_1h,
        percent_change_24h: coin.quote[currency].percent_change_24h,
        percent_change_7d: coin.quote[currency].percent_change_7d,
        percent_change_30d: coin.quote[currency].percent_change_30d,
        percent_change_60d: coin.quote[currency].percent_change_60d,
        percent_change_90d: coin.quote[currency].percent_change_90d
      }));

      setData(formattedData);
      setLoading(false);
      setLastFetch(Date.now());
      console.log(` Data refreshed at ${new Date().toLocaleTimeString()} | Currency: ${currency} | Page: ${currentPage}`);
    } catch (err) {
      console.error('Error fetching crypto data:', err);
      setError(err.message || 'Failed to fetch data');
      setLoading(false);
    }
  };
  }, [currency, currentPage]);

  // Set up persistent interval (only runs once on mount)
  useEffect(() => {
    console.log(' Setting up boundary-aligned auto-refresh interval');

    let intervalId;
    const timeoutId = setTimeout(() => {
      if (fetchDataRef.current) {
        fetchDataRef.current(false);
      }

      intervalId = setInterval(() => {
        console.log(` Auto-refresh triggered at ${new Date().toLocaleTimeString()}`);
        if (fetchDataRef.current) {
          fetchDataRef.current(false);
        }
      }, REFRESH_INTERVAL);
    }, getDelayToNextBoundary());

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) {
        console.log(` Cleaning up interval ${intervalId} on unmount`);
        clearInterval(intervalId);
      }
    };
  }, []); // Empty array = runs once, never recreated

  // Fetch data when currency or page changes
  useEffect(() => {
    console.log(` Currency or page changed - fetching data immediately`);
    if (fetchDataRef.current) {
      fetchDataRef.current(true);
    }
  }, [currency, currentPage]);

  return { data, loading, error, lastFetch };
};

// eslint-disable-next-line react-refresh/only-export-components
export const useFavoritesData = (favoriteIds, currency) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const fetchDataRef = useRef(null);

  // Update fetch function when favoriteIds or currency changes
  useEffect(() => {
    fetchDataRef.current = async () => {
      if (!favoriteIds || favoriteIds.length === 0) {
        setData([]);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const ids = [...favoriteIds].map(String).sort((a, b) => Number(a) - Number(b)).join(',');

        // Always route through backend for shared, consistent snapshots across devices.
        const response = await axios.get('/api/crypto', {
          params: {
            ids: ids,
            convert: currency,
            _t: Date.now()
          },
          timeout: REQUEST_TIMEOUT,
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        });

        // The v2 API returns data as an object with IDs as keys
        const cryptoData = response.data.data;
        const formattedData = Object.values(cryptoData).map((coin) => ({
          rank: coin.cmc_rank,
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          price: coin.quote[currency].price,
          change: coin.quote[currency].percent_change_24h,
          marketCap: coin.quote[currency].market_cap,
          icon: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
          // Volume data
          volume_24h: coin.quote[currency].volume_24h,
          volume_24h_reported: coin.quote[currency].volume_24h_reported,
          volume_7d: coin.quote[currency].volume_7d,
          volume_7d_reported: coin.quote[currency].volume_7d_reported,
          volume_30d: coin.quote[currency].volume_30d,
          volume_30d_reported: coin.quote[currency].volume_30d_reported,
          volume_change_24h: coin.quote[currency].volume_change_24h,
          // Percent changes
          percent_change_1h: coin.quote[currency].percent_change_1h,
          percent_change_24h: coin.quote[currency].percent_change_24h,
          percent_change_7d: coin.quote[currency].percent_change_7d,
          percent_change_30d: coin.quote[currency].percent_change_30d,
          percent_change_60d: coin.quote[currency].percent_change_60d,
          percent_change_90d: coin.quote[currency].percent_change_90d
        }));

        setData(formattedData);
        setLoading(false);
        console.log(` Favorites data refreshed at ${new Date().toLocaleTimeString()} | Currency: ${currency} | Count: ${formattedData.length}`);
      } catch (err) {
        console.error('Error fetching favorites data:', err);
        setError(err.message || 'Failed to fetch favorites data');
        setLoading(false);
      }
    };
  }, [favoriteIds, currency]);

  // Set up persistent interval for favorites (only runs once on mount)
  useEffect(() => {
    console.log(' Setting up boundary-aligned favorites auto-refresh interval');

    let intervalId;
    const timeoutId = setTimeout(() => {
      if (fetchDataRef.current) {
        fetchDataRef.current();
      }

      intervalId = setInterval(() => {
        console.log(` Favorites auto-refresh triggered at ${new Date().toLocaleTimeString()}`);
        if (fetchDataRef.current) {
          fetchDataRef.current();
        }
      }, REFRESH_INTERVAL);
    }, getDelayToNextBoundary());

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) {
        console.log(` Cleaning up favorites interval ${intervalId}`);
        clearInterval(intervalId);
      }
    };
  }, []); // Empty array = runs once, never recreated

  // Fetch data when favoriteIds or currency changes
  useEffect(() => {
    console.log(` Favorites or currency changed - fetching data immediately`);
    if (fetchDataRef.current) {
      fetchDataRef.current();
    }
  }, [favoriteIds, currency]);

  return { data, loading, error };
};

export { ITEMS_PER_PAGE };
