import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

type Result<T> = { key: string; data?: T; error?: ApiError };

/** Loads data for `key`; a late response for an older key is ignored. */
export function useResource<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<Result<T>>();
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setResult({ key: requestKey, data }),
      (error: unknown) => {
        const apiError =
          error instanceof ApiError ? error : new ApiError('Something went wrong', 'UNKNOWN');
        if (active) setResult({ key: requestKey, error: apiError });
      },
    );
    return () => {
      active = false;
    };
    // `load` is recreated on every render; `requestKey` describes what it fetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const current = result?.key === requestKey ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !current, reload };
}
