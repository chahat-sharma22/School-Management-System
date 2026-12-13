"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";
import { FaMapMarkerAlt } from "react-icons/fa";
import { Button } from "@mui/material";

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  latitude: string;
  longitude: string;
  locationName?: string;
}

export function MapModal({ isOpen, onClose, latitude, longitude, locationName }: MapModalProps): React.ReactNode {
  const hasValidCoordinates = latitude && longitude && latitude !== "" && longitude !== "";
  const [mapError, setMapError] = React.useState(false);

  const openInGoogleMaps = (): void => {
    if (hasValidCoordinates) {
      const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
      window.open(url, "_blank");
    }
  };

  const openInAppleMaps = (): void => {
    if (hasValidCoordinates) {
      const url = `https://maps.apple.com/?q=${latitude},${longitude}`;
      window.open(url, "_blank");
    }
  };

  const handleMapError = (): void => {
    setMapError(true);
  };

  // Reset map error when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setMapError(false);
    }
  }, [isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Location Details"
      subTitle={locationName ? `Location: ${locationName}` : "View pickup point location"}
      icon={<FaMapMarkerAlt className="bg-blue-100 text-[#4E99AD]"/>}
      size="xl"
    >
      <div className="px-6 pb-6 max-h-[80vh] overflow-y-auto">
        {hasValidCoordinates ? (
          <div className="space-y-4">
            {/* Coordinates Display */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <h3 className="text-lg font-medium text-gray-900">Coordinates</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                  <div className="bg-white border border-gray-300 rounded-md px-3 py-2 text-sm">{latitude}</div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                  <div className="bg-white border border-gray-300 rounded-md px-3 py-2 text-sm">{longitude}</div>
                </div>
              </div>
            </div>

            {/* Interactive Google Map */}
            <div className="bg-gray-100 border border-gray-300 rounded-lg overflow-hidden">
              {!mapError ? (
                <iframe
                  src={`https://www.google.com/maps?q=${latitude},${longitude}&hl=en&z=15&output=embed`}
                  width="100%"
                  height="380"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title={`Map showing location: ${locationName || "Pickup Point"}`}
                  onError={handleMapError}
                />
              ) : (
                <div className="h-96 flex flex-col items-center justify-center bg-gray-50">
                  <FaMapMarkerAlt size={48} className="text-gray-400 mb-3" />
                  <p className="text-gray-600 text-center mb-2">Unable to load interactive map</p>
                  <p className="text-sm text-gray-500 text-center mb-4">
                    Location: {latitude}, {longitude}
                  </p>
                  <Button variant="outlined" onClick={openInGoogleMaps} size="small">
                    Open in Google Maps
                  </Button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="contained"
                color="primary"
                onClick={openInGoogleMaps}
                className="flex-1"
                startIcon={<FaMapMarkerAlt />}
              >
                Open in Google Maps
              </Button>
              <Button variant="outlined" onClick={openInAppleMaps} className="flex-1" startIcon={<FaMapMarkerAlt />}>
                Open in Apple Maps
              </Button>
            </div>

            {/* Copy Coordinates */}
            {/* <div className="flex justify-center">
              <Button
                variant="text"
                onClick={() => {
                  navigator.clipboard.writeText(`${latitude}, ${longitude}`);
                }}
                className="text-sm"
              >
                Copy Coordinates
              </Button>
            </div> */}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="bg-gray-50 rounded-lg p-8 border-2 border-dashed border-gray-300">
              <FaMapMarkerAlt size={48} className="text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Location Data</h3>
              <p className="text-gray-600 mb-4">
                This pickup point doesn't have latitude or longitude coordinates set.
              </p>
              <p className="text-sm text-gray-500">Please add all coordinates to view the location on the map.</p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
