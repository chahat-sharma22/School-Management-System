"use client";

import React, { useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { useTranslation } from "react-i18next";

interface QrScannerProps {
  onScanSuccess?: (decodedText: string) => void;
  onScanError?: (errorMessage: string) => void; // 👈 added this line
  facingMode?: "user" | "environment";
}

const QrScanner: React.FC<QrScannerProps> = ({ onScanSuccess, onScanError, facingMode = "environment" }) => {
  const qrRegionId = "qr-reader";
  const { t } = useTranslation();
  const html5QrRef = useRef<Html5Qrcode | null>(null);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const startScanner = async () => {
      if (!isMounted || hasStartedRef.current) return;
      hasStartedRef.current = true;

      try {
        const html5Qr = new Html5Qrcode(qrRegionId);
        html5QrRef.current = html5Qr;

        await html5Qr.start(
          { facingMode },
          {
            fps: 10,
            qrbox: { width: 550, height: 550 },
            aspectRatio: 1.0
          },
          (decodedText) => {
            onScanSuccess?.(decodedText);
          },
          (errorMessage) => {
            onScanError?.(errorMessage); // 👈 handled safely
          }
        );
      } catch (err) {
        console.error("Failed to start scanner:", err);
        onScanError?.(t("qrAttendance.errorStartScanner"));
      }
    };

    const timeout = setTimeout(() => startScanner(), 300);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
      const stopScanner = async () => {
        if (html5QrRef.current) {
          try {
            await html5QrRef.current.stop();
            await html5QrRef.current.clear();
          } catch {
            /* ignore cleanup errors */
          } finally {
            hasStartedRef.current = false;
          }
        }
      };
      stopScanner();
    };
  }, [facingMode, onScanSuccess, onScanError]);

  return (
    <div className="flex flex-col items-center justify-center">
      <div
        id={qrRegionId}
        style={{
          width: "550px",
          height: "550px",
          backgroundColor: "#000", // fallback
          borderRadius: "12px",
          overflow: "hidden"
        }}
      />
    </div>
  );
};

export default QrScanner;
