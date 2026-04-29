import { useEffect, useState } from 'react';
import { getDailyVerse, DailyVerse } from './quran';

export function useDailyVerse() {
  const [verse, setVerse] = useState<DailyVerse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDailyVerse()
      .then(setVerse)
      .finally(() => setLoading(false));
  }, []);

  return { verse, loading };
}
