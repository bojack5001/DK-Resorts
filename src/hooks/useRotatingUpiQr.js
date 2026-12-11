import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  QR_ROTATION_SECONDS,
  buildUpiUri,
  buildUpiIntentLinks,
  generateQrSessionToken,
} from '../lib/youpiConfig';
import { generateQrSvg } from '../lib/youpiQr';

/**
 * Generates a live UPI QR code for the resort's Canara Bank VPA that
 * automatically rotates to a fresh QR matrix every 5 minutes (300s).
 */
export function useRotatingUpiQr({
  amount = 0,
  orderId = 'DKS',
  note = 'DK Star Resorts Payment',
  active = true,
  rotationSeconds = QR_ROTATION_SECONDS,
} = {}) {
  const [cycle, setCycle] = useState(1);
  const [timeLeft, setTimeLeft] = useState(rotationSeconds);
  const [sessionToken, setSessionToken] = useState(() =>
    generateQrSessionToken(orderId, 1)
  );
  const [generatedAt, setGeneratedAt] = useState(() => new Date());

  // Reset session when modal/page re-activates or orderId changes
  useEffect(() => {
    if (!active) return;
    setCycle(1);
    setTimeLeft(rotationSeconds);
    setSessionToken(generateQrSessionToken(orderId, 1));
    setGeneratedAt(new Date());
  }, [active, orderId, rotationSeconds]);

  // 1-second tick; auto-rotates QR at 00:00 back to 05:00
  useEffect(() => {
    if (!active) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setCycle((prevCycle) => {
            const nextCycle = prevCycle + 1;
            setSessionToken(generateQrSessionToken(orderId, nextCycle));
            setGeneratedAt(new Date());
            return nextCycle;
          });
          return rotationSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [active, orderId, rotationSeconds]);

  const refreshNow = useCallback(() => {
    setCycle((prevCycle) => {
      const nextCycle = prevCycle + 1;
      setSessionToken(generateQrSessionToken(orderId, nextCycle));
      setGeneratedAt(new Date());
      return nextCycle;
    });
    setTimeLeft(rotationSeconds);
  }, [orderId, rotationSeconds]);

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [timeLeft]);

  const upiUri = useMemo(() => {
    return buildUpiUri({
      amount,
      orderId,
      note: `${note} [QR#${cycle}]`,
      tr: sessionToken,
    });
  }, [amount, orderId, note, cycle, sessionToken]);

  const qrSvgString = useMemo(() => {
    return generateQrSvg(upiUri, 220);
  }, [upiUri]);

  const appLinks = useMemo(() => {
    return buildUpiIntentLinks({
      amount,
      orderId,
      note: `${note} [QR#${cycle}]`,
      tr: sessionToken,
    });
  }, [amount, orderId, note, cycle, sessionToken]);

  return {
    cycle,
    timeLeft,
    formattedTimer,
    sessionToken,
    generatedAt,
    upiUri,
    qrSvgString,
    appLinks,
    refreshNow,
  };
}
