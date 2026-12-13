"use client";
import React, { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Loader from "./loader";
import { Camera, Scan, User, CheckCircle, AlertCircle, RotateCcw, QrCode } from "lucide-react";
import { trytonApiCall } from "@/lib/utils";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";
import Spinner from "@/components/ui/Spinner";

interface AttendanceSettings {
  id?: number;
  tenant: number;
  auto_attendance: boolean;
  select_camera: string;
}

interface ScanResult {
  message: string;
  error: string;
  class: string;
  roll_number: string;
  section: string;
  student_name: string;
  student_photo: string;
}

interface StudentData {
  class: string;
  roll_number: string;
  section: string;
  student_name: string;
  student_photo: string;
}

const QrScanner = dynamic(() => import("./QrScanner"), { ssr: false });

const ScanPage = () => {
  const [isScanning, setIsScanning] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [scannerKey, setScannerKey] = useState(0);
  const hasScanned = useRef(false);
  const lastScannedText = useRef<string | null>(null);
  const [selectedCamera, setSelectedCamera] = useState("back");
  const [studentData, setStudentData] = useState<StudentData | null>(null);
  const [showSuccessSVG, setShowSuccessSVG] = useState(false);
  const { t } = useTranslation();

  // Safely get tenantId
  const getTenantId = (): number => {
    if (typeof window === "undefined") return 0;
    return parseInt(localStorage.getItem("tenantIDs") ?? "0");
  };

  const tenantId = getTenantId();

  // Fetch camera preference from settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const readPayload = {
          jsonrpc: "2.0",
          method: "model.school.qr.attendance.settings.search_read",
          params: [[["tenant", "=", tenantId]], 0, null, null, ["id", "tenant", "auto_attendance", "select_camera"], {}]
        };

        const response = (await trytonApiCall(readPayload)) as AttendanceSettings[];

        if (response && response.length > 0) {
          const settings = response[0];
          setSelectedCamera(settings.select_camera || "back");
        }
      } catch (err) {
        console.error("Error fetching settings:", err);
      }
    };

    if (tenantId) {
      fetchSettings();
    }
  }, [tenantId]);

  const handleScanSuccess = useCallback(async (decodedText: string, decodedResult?: any) => {
    if (hasScanned.current || lastScannedText.current === decodedText) {
      return;
    }

    try {
      hasScanned.current = true;
      lastScannedText.current = decodedText;
      setLoading(true);
      setIsScanning(false);
      setError(null);
      setShowSuccessSVG(false);

      const now = new Date();
      const currentDate = now.toISOString().split("T")[0];
      const currentTime = now.toTimeString().split(" ")[0];

      const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}api/attendance-mark/scan/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Session ${localStorage.getItem("authToken") || ""}`,
          "X-Session-Id": localStorage.getItem("userId") || "",
          "X-Session-Token": `Session ${localStorage.getItem("authToken") || ""}`
        },
        body: JSON.stringify({
          tenant: localStorage.getItem("tenantIDs"),
          code: decodedText,
          date: currentDate,
          time: currentTime
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = (await response.json()) as ScanResult;
      setScannedResult(data.message);

      // Set student data if available
      if (data.student_name) {
        setStudentData({
          class: data.class,
          roll_number: data.roll_number,
          section: data.section,
          student_name: data.student_name,
          student_photo: data.student_photo
        });
      }

      // Show toast based on response
      if (data.message) {
        toast.custom((t) => <Toast type="success" message={data.message} onClose={() => toast.dismiss(t.id)} />, {
          duration: 5000
        });
      } else if (data.error) {
        toast.custom((t) => <Toast type="error" message={data.error} onClose={() => toast.dismiss(t.id)} />, {
          duration: 5000
        });
      }

      // After 5 seconds, show success SVG and reset student data
      setTimeout(() => {
        setStudentData(null);
        setShowSuccessSVG(true);
      }, 5000);
    } catch (err) {
      // Safe error handling
      const errorMessage = err instanceof Error ? err.message : t("qrAttendance.errorUnknown");
      setError(errorMessage);
      toast.custom((t) => <Toast type="error" message={errorMessage} onClose={() => toast.dismiss(t.id)} />, {
        duration: 5000
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleScanError = useCallback((errorMessage: string) => {
    // Only log non-common errors
    if (!errorMessage.includes("NotFoundException")) {
      console.log("Scan error:", errorMessage);
    }
  }, []);

  const resetScanner = () => {
    console.log("Resetting scanner...");
    setScannedResult(null);
    setError(null);
    setLoading(false);
    setStudentData(null);
    setShowSuccessSVG(false);

    hasScanned.current = false;
    lastScannedText.current = null;

    setIsScanning(true);
    setScannerKey((prevKey) => prevKey + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#4E99AD]/10 to-[#4E99AD]/5 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center flex flex-col items-center justify-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="w-20 h-20 bg-[#4E99AD]/10 rounded-full flex items-center justify-center">
                <Scan className="w-10 h-10 text-[#4E99AD] animate-pulse" />
              </div>
            </div>
          </div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">{t("qrAttendance.processingTitle")}</h3>
          <p className="text-gray-600 mb-6">{t("qrAttendance.processingDesc")}</p>
          <Spinner size={30} color="#4E99AD" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg overflow-hidden">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-center space-x-3">
          <div className="bg-[#4E99AD] p-2 rounded-lg">
            <QrCode className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t("qrAttendance.title")}</h1>
            <p className="text-gray-600">{t("qrAttendance.subtitle")}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-col mx-auto px-4 py-4 gap-0 bg-white w-[65%]">
        {/* Body */}
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Scanner Section */}
          <div className="bg-white rounded-2xl shadow-xl">
            {/* Scanner Container */}
            <div className="relative bg-gray-100 border-black border rounded-xl overflow-hidden aspect-square flex items-center justify-center">
              <QrScanner
                key={scannerKey}
                onScanSuccess={handleScanSuccess}
                onScanError={handleScanError}
                facingMode={selectedCamera === "front" ? "user" : "environment"}
              />
            </div>
          </div>

          {/* Status Section */}
          <div className="space-y-6 rounded-2xl shadow-xl bg-white aspect-square flex items-center justify-center border-black border">
            {isScanning ? (
              // Default State - SVG 1 (QR Scanner Icon)
              <div className="flex flex-col items-center justify-center p-6">
                <svg fill="#000000" viewBox="0 0 1000 1000" className="w-58 h-58">
                  <g>
                    <g transform="translate(0.000000,511.000000) scale(0.100000,-0.100000)">
                      <path d="M3855,3806.3V3063H2404.6c-930.1,0-1484.5-8-1542.8-22.1c-297.3-68.3-576.5-313.4-707.1-622.7l-46.2-108.5l-6-2890.7c-6-3188-12.1-3011.2,120.5-3242.2c78.3-138.6,241.1-301.3,381.7-381.7c231-132.6-66.3-124.6,4395.3-124.6c4461.6,0,4164.3-8,4395.3,124.6c140.6,80.4,303.3,243.1,381.7,381.7c132.6,231,126.6,54.2,120.5,3242.2l-6,2890.7l-46.2,110.5c-102.5,245.1-341.5,484.1-584.6,586.6l-112.5,46.2l-1500.6,6l-1502.6,6v741.3v743.3H5000H3855V3806.3z M5542.4,3103.2v-843.7H5000h-542.4v843.7v843.7H5000h542.4V3103.2z M3855,2058.6v-401.8h1145h1145v401.8v401.8h1468.4c1645.2,0,1570.9,6,1645.2-142.6c40.2-74.3,40.2-140.6,40.2-2955c0-2750.1-2-2882.6-36.2-2946.9c-20.1-38.2-68.3-86.4-106.5-106.5c-64.3-34.2-235-36.2-4156.2-36.2c-3921.2,0-4092,2-4156.2,36.2c-38.2,20.1-86.4,68.3-106.5,106.5c-34.1,64.3-36.2,196.9-36.2,2951c0,2754.1,2,2886.7,36.2,2951c20.1,38.2,68.3,86.4,106.5,106.5c64.3,34.1,152.7,36.2,1538.8,36.2H3855V2058.6z" />
                      <path d="M2629.6,991.9c-158.7-30.1-375.7-152.7-510.2-287.3c-283.2-281.2-377.7-650.9-251.1-988.3c24.1-62.3,38.2-114.5,34.1-116.5c-2-4-48.2-34.1-98.4-68.3C1617.2-595,1444.4-820,1358-1051.1c-38.2-104.5-42.2-164.7-50.2-670.9l-8-558.4h1508.6H4317v490.2c0,269.2-8,538.4-20.1,596.6c-34.2,184.8-168.7,429.9-319.4,580.6c-74.3,72.3-170.7,152.7-214.9,178.8l-80.4,44.2l46.2,134.6c114.5,337.5,22.1,668.9-265.2,960.2C3220.2,951.7,2930.9,1050.2,2629.6,991.9z M2991.2,367.2c48.2-26.1,104.5-68.3,124.6-96.4c52.2-72.3,76.3-233,54.2-347.5C3133.8-271.6,3015.3-360,2790.3-360c-253.1,0-381.7,130.6-381.7,387.7c0,239,142.6,383.7,381.7,383.7C2866.6,411.4,2930.9,397.3,2991.2,367.2z M2557.3-922.5c144.6-46.2,357.6-40.2,520.3,16.1c182.8,62.3,329.5,42.2,472.1-62.3c118.5-88.4,152.7-184.8,160.7-462l8-247.1h-906h-906v212.9c0,118.5,10,249.1,22.1,291.3c28.1,94.4,122.5,208.9,202.9,251.1c80.4,42.2,216.9,64.3,277.2,46.2C2436.8-884.3,2503.1-906.4,2557.3-922.5z" />
                      <path d="M4979.9-10.5v-301.3h1707.5h1707.5v301.3v301.3H6687.4H4979.9V-10.5z" />
                      <path d="M4979.9-1256v-301.3h813.6h813.6v301.3v301.3h-813.6h-813.6V-1256z" />
                    </g>
                  </g>
                </svg>
                <p className="mt-4 text-lg font-medium text-gray-700">{t("qrAttendance.ready")}</p>
                <p className="text-sm text-gray-500 text-center mt-2">
                  {t("qrAttendance.pointCamera")}
                </p>
              </div>
            ) : studentData ? (
              // Show User Data for 5 seconds after scan
              <div className="flex flex-col items-center justify-center p-6 bg-white gap-4">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-green-500">
                  <Image
                    height={96}
                    width={96}
                    src={studentData.student_photo}
                    alt={t("qrAttendance.studentPhotoAlt")}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-xl font-semibold text-gray-800 text-center">{studentData.student_name}</div>
                <div className="text-md font-semibold text-gray-600 flex gap-2 items-center">
                  <span>{studentData.class}</span>
                  <span>•</span>
                  <span>{studentData.section}</span>
                  <span>•</span>
                  <span>({studentData.roll_number})</span>
                </div>
                <div className="flex items-center gap-2 text-green-600 mt-2">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">{t("qrAttendance.markedSuccess")}</span>
                </div>
              </div>
            ) : showSuccessSVG ? (
              // After 5 seconds, show SVG 2 (Success Checkmark)
              <div className="flex flex-col items-center justify-center p-6">
                <svg
                  viewBox="-2.4 -2.4 28.80 28.80"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-58 h-58"
                >
                  <g id="SVGRepo_iconCarrier">
                    <path
                      d="M18 13C17.06 13 16.19 13.33 15.5 13.88C14.58 14.61 14 15.74 14 17C14 17.75 14.21 18.46 14.58 19.06C15.27 20.22 16.54 21 18 21C19.01 21 19.93 20.63 20.63 20C20.94 19.74 21.21 19.42 21.42 19.06C21.79 18.46 22 17.75 22 17C22 14.79 20.21 13 18 13ZM20.07 16.57L17.94 18.54C17.8 18.67 17.61 18.74 17.43 18.74C17.24 18.74 17.05 18.67 16.9 18.52L15.91 17.53C15.62 17.24 15.62 16.76 15.91 16.47C16.2 16.18 16.68 16.18 16.97 16.47L17.45 16.95L19.05 15.47C19.35 15.19 19.83 15.21 20.11 15.51C20.39 15.81 20.37 16.28 20.07 16.57Z"
                      fill="#4eaa03"
                    />
                    <path
                      opacity="0.4"
                      d="M21.0901 21.5C21.0901 21.78 20.8701 22 20.5901 22H3.41016C3.13016 22 2.91016 21.78 2.91016 21.5C2.91016 17.36 6.99015 14 12.0002 14C13.0302 14 14.0302 14.14 14.9502 14.41C14.3602 15.11 14.0002 16.02 14.0002 17C14.0002 17.75 14.2101 18.46 14.5801 19.06C14.7801 19.4 15.0401 19.71 15.3401 19.97C16.0401 20.61 16.9702 21 18.0002 21C19.1202 21 20.1302 20.54 20.8502 19.8C21.0102 20.34 21.0901 20.91 21.0901 21.5Z"
                      fill="#4eaa03"
                    />
                    <path
                      d="M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12Z"
                      fill="#4eaa03"
                    />
                  </g>
                </svg>
                <div className="flex items-center gap-2 text-green-600 mt-2">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">{t("qrAttendance.markedSuccess")}</span>
                </div>
              </div>
            ) : (
              // Fallback - Show SVG 1 if no student data and not showing success
              <div className="flex flex-col items-center justify-center p-6">
                <svg fill="#000000" viewBox="0 0 1000 1000" className="w-32 h-32">
                  <g>
                    <g transform="translate(0.000000,511.000000) scale(0.100000,-0.100000)">
                      <path d="M3855,3806.3V3063H2404.6c-930.1,0-1484.5-8-1542.8-22.1c-297.3-68.3-576.5-313.4-707.1-622.7l-46.2-108.5l-6-2890.7c-6-3188-12.1-3011.2,120.5-3242.2c78.3-138.6,241.1-301.3,381.7-381.7c231-132.6-66.3-124.6,4395.3-124.6c4461.6,0,4164.3-8,4395.3,124.6c140.6,80.4,303.3,243.1,381.7,381.7c132.6,231,126.6,54.2,120.5,3242.2l-6,2890.7l-46.2,110.5c-102.5,245.1-341.5,484.1-584.6,586.6l-112.5,46.2l-1500.6,6l-1502.6,6v741.3v743.3H5000H3855V3806.3z M5542.4,3103.2v-843.7H5000h-542.4v843.7v843.7H5000h542.4V3103.2z M3855,2058.6v-401.8h1145h1145v401.8v401.8h1468.4c1645.2,0,1570.9,6,1645.2-142.6c40.2-74.3,40.2-140.6,40.2-2955c0-2750.1-2-2882.6-36.2-2946.9c-20.1-38.2-68.3-86.4-106.5-106.5c-64.3-34.2-235-36.2-4156.2-36.2c-3921.2,0-4092,2-4156.2,36.2c-38.2,20.1-86.4,68.3-106.5,106.5c-34.1,64.3-36.2,196.9-36.2,2951c0,2754.1,2,2886.7,36.2,2951c20.1,38.2,68.3,86.4,106.5,106.5c64.3,34.1,152.7,36.2,1538.8,36.2H3855V2058.6z" />
                      <path d="M2629.6,991.9c-158.7-30.1-375.7-152.7-510.2-287.3c-283.2-281.2-377.7-650.9-251.1-988.3c24.1-62.3,38.2-114.5,34.1-116.5c-2-4-48.2-34.1-98.4-68.3C1617.2-595,1444.4-820,1358-1051.1c-38.2-104.5-42.2-164.7-50.2-670.9l-8-558.4h1508.6H4317v490.2c0,269.2-8,538.4-20.1,596.6c-34.2,184.8-168.7,429.9-319.4,580.6c-74.3,72.3-170.7,152.7-214.9,178.8l-80.4,44.2l46.2,134.6c114.5,337.5,22.1,668.9-265.2,960.2C3220.2,951.7,2930.9,1050.2,2629.6,991.9z M2991.2,367.2c48.2-26.1,104.5-68.3,124.6-96.4c52.2-72.3,76.3-233,54.2-347.5C3133.8-271.6,3015.3-360,2790.3-360c-253.1,0-381.7,130.6-381.7,387.7c0,239,142.6,383.7,381.7,383.7C2866.6,411.4,2930.9,397.3,2991.2,367.2z M2557.3-922.5c144.6-46.2,357.6-40.2,520.3,16.1c182.8,62.3,329.5,42.2,472.1-62.3c118.5-88.4,152.7-184.8,160.7-462l8-247.1h-906h-906v212.9c0,118.5,10,249.1,22.1,291.3c28.1,94.4,122.5,208.9,202.9,251.1c80.4,42.2,216.9,64.3,277.2,46.2C2436.8-884.3,2503.1-906.4,2557.3-922.5z" />
                      <path d="M4979.9-10.5v-301.3h1707.5h1707.5v301.3v301.3H6687.4H4979.9V-10.5z" />
                      <path d="M4979.9-1256v-301.3h813.6h813.6v301.3v301.3h-813.6h-813.6V-1256z" />
                    </g>
                  </g>
                </svg>
                <p className="mt-4 text-lg font-medium text-gray-700">{t("qrAttendance.ready")}</p>
                <p className="text-sm text-gray-500 text-center mt-2">
                  {t("qrAttendance.pointCamera")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScanPage;
