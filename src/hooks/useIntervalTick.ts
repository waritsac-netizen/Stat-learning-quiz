import {useEffect, useRef} from 'react';

/**
 * Runs a single 1-second interval while `isActive` is true,
 * cleaning up automatically on pause, question switch, or unmount.
 */
export function useIntervalTick(isActive: boolean, onTick: () => void): void {
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    if (!isActive) {
      return;
    }

    const intervalId = window.setInterval(() => {
      onTickRef.current();
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isActive]);
}
