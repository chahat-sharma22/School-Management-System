/* eslint-disable max-len */
"use client";

// ===== Package Imports =====
import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

// ===== MUI Imports =====
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Box from "@mui/material/Box";

// ===== Component Imports =====
import CardHeader from "@/shared/core/CardHeader";
import ResponsiveGrid from "@/shared/core/ResponsiveGrid";

// ===== Function Imports =====
import { useTranslation } from "react-i18next";
// import { useQuery } from "@tanstack/react-query";
// import { buildQueryParams } from "@/shared/lib/utils/helper";

// ===== Icon Imports =====
import { MdDirectionsBus, MdChevronLeft, MdChevronRight } from "react-icons/md";
import { FaBusAlt } from "react-icons/fa";

// ===== Service Imports =====
// import { getStudentTransportRouteDetails } from "@/shared/services/transport";
import Loading from "@/shared/core/Loading";

// Hard Coded Student ID
// const studentId = 79;

const TransportRoutes = (): React.ReactNode => {
  // ===== Translation Hooks =====
  const { t } = useTranslation();

  // ===== Timeline Navigation State =====
  const [currentPage, setCurrentPage] = useState(0);
  const [animationDirection, setAnimationDirection] = useState<"left" | "right">("right");
  const itemsPerPage = 4; // Show 4 items at a time
  // const {
  //   data: {
  //     data: dummyData = {
  //       route: { name: "" },
  //       vehicle: { image: "", number: "", model: "", made: "", driverName: "", driverLicence: "", driverContact: "" },
  //       pickup_points: { pickupPoints: [] }
  //     }
  //   } = {},
  //   isLoading
  // } = useQuery({
  //   queryKey: ["transport-routes"],
  //   queryFn: () =>
  //     getStudentTransportRouteDetails(
  //       buildQueryParams({ andConditions: [{ field: "id", operator: "=", value: Number(studentId) }] })
  //     ) as any
  // });

  const isLoading = false;
  const studentData = {
    id: 79,
    route: {
      id: 7,
      name: "John"
    },
    vehicle: {
      id: 2,
      number: "BUS001",
      model: "Mercedes Sprinter",
      made: 2020,
      image:
        "https://sonal-tryton-bucket.s3.eu-west-3.amazonaws.com/sonal-tryton-bucket/tenant_81/transport/transport_vehicle_images/2025/09/20250904_130631_bb805db9-0c99-478b-8c14-607354dd0542.jpg",
      driverName: "John Smith",
      driverLicence: "DL123456",
      driverContact: "+12345679"
    },
    pickup_points: {
      current: 7,
      pickupPoints: [
        {
          sequence: 3,
          distance_km: "4.5",
          pickup_point: 6,
          pickup_time: "08:46:00",
          id: 7,
          monthly_fees: "42.06",
          is_deleted: false,
          "pickup_point.": {
            name: "Motia's Building",
            id: 6
          }
        },
        {
          sequence: 4,
          distance_km: "5.0",
          pickup_point: 11,
          pickup_time: "09:00:00",
          id: 13,
          monthly_fees: "23.00",
          is_deleted: false,
          "pickup_point.": {
            name: "Panchsheel Enclave",
            id: 11
          }
        }
      ]
    }
  };

  if (isLoading) return <Loading />;
  if (!studentData) return <Loading title={t("Student not found")} subtitle={t("Please try again later")} />;

  // ===== Timeline Navigation Functions =====
  // Calculate overlapping pagination
  const getStartIndex = (page: number): number => {
    if (page === 0) return 0;
    return Math.min(page * 3, studentData.pickup_points.pickupPoints.length - itemsPerPage); // Move by 3, show 4
  };

  const totalPages = Math.max(1, Math.ceil((studentData.pickup_points.pickupPoints.length - 1) / 3));

  const handlePrevious = (): void => {
    if (currentPage > 0) {
      setAnimationDirection("right"); // Animation goes right when clicking left
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNext = (): void => {
    if (currentPage < totalPages - 1) {
      setAnimationDirection("left"); // Animation goes left when clicking right
      setCurrentPage(currentPage + 1);
    }
  };

  const canGoPrevious = currentPage > 0;
  const canGoNext = currentPage < totalPages - 1;

  // Get current page items with overlapping logic
  const getCurrentPageItems = (): any[] => {
    const startIndex = getStartIndex(currentPage);
    const endIndex = Math.min(startIndex + itemsPerPage, studentData.pickup_points.pickupPoints.length);
    return studentData.pickup_points.pickupPoints.slice(startIndex, endIndex);
  };

  // ===== Render =====
  return (
    <Stack className="mx-4 my-3">
      {/* ===== Transport Routes ===== */}
      <Card className="max-w-screen-2xl w-full mx-auto">
        <Stack padding={3} gap={2}>
          {/* ===== Card Header ===== */}
          <CardHeader
            title={t("Transport Routes")}
            startIcon={<MdDirectionsBus size={28}  className="text-[#4E99AD]"/>}
            subTitle={t("Route and list of pickup points")}
          />
          <Divider />
          {/* ===== Route & Pickup Point Content ===== */}
          <Stack gap={6}>
            {/* ===== Route Title & Vehicle  Details ===== */}
            <Stack gap={2}>
              <Typography variant="h5">
                {t("Route title")}: {studentData.route.name}
              </Typography>
              {/* ===== Vehicle Image & Details ===== */}
              <ResponsiveGrid containerName="vehicle-image-n-details" direction="row" gap={4}>
                <Card
                  sx={{
                    width: "160px",
                    minWidth: "160px",
                    height: "160px",
                    aspectRatio: "1",
                    border: "1px solid #e0e0e0"
                  }}
                >
                  {studentData.vehicle.image ? (
                    <Image
                      src={studentData.vehicle.image}
                      alt={t("Vehicle Image")}
                      width={160}
                      height={160}
                      style={{ objectFit: "cover", width: "160px", height: "160px" }}
                    />
                  ) : (
                    <Stack justifyContent="center" alignItems="center" height="100%">
                      <FaBusAlt size={48} />
                    </Stack>
                  )}
                </Card>
                <ResponsiveGrid
                  containerName="vehicle-details"
                  // display="grid"
                  flexWrap="wrap"
                  direction="row"
                  gap={2}
                  conatinerQuery={{
                    1360: { "& > div": { width: "calc(32% - 9px)" } },
                    800: {
                      "& > div": { width: "calc(50% - 9px)" }
                    },
                    600: {
                      "& > div": { width: "100%" }
                    }
                  }}
                  // gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))"
                >
                  <Stack gap={1} direction="row">
                    <Typography variant="h6" fontWeight="500" whiteSpace="nowrap">
                      {t("Vehicle Number")}:
                    </Typography>
                    <Typography variant="body1" whiteSpace="pre-line">
                      {studentData.vehicle.number}
                    </Typography>
                  </Stack>
                  <Stack gap={1} direction="row">
                    <Typography variant="h6" fontWeight="500" whiteSpace="nowrap">
                      {t("Vehicle Model")}:
                    </Typography>
                    <Typography variant="body1" whiteSpace="pre-line">
                      {studentData.vehicle.model}
                    </Typography>
                  </Stack>
                  <Stack gap={1} direction="row">
                    <Typography variant="h6" fontWeight="500" whiteSpace="nowrap">
                      {t("Vehicle Made")}:
                    </Typography>
                    <Typography variant="body1" whiteSpace="pre-line">
                      {studentData.vehicle.made}
                    </Typography>
                  </Stack>
                  <Stack gap={1} direction="row">
                    <Typography variant="h6" fontWeight="500" whiteSpace="nowrap">
                      {t("Driver Name")}:
                    </Typography>
                    <Typography variant="body1" whiteSpace="pre-line">
                      {studentData.vehicle.driverName}
                    </Typography>
                  </Stack>
                  <Stack gap={1} direction="row">
                    <Typography variant="h6" fontWeight="500" whiteSpace="nowrap">
                      {t("Driver Licence")}:
                    </Typography>
                    <Typography variant="body1" whiteSpace="pre-line">
                      {studentData.vehicle.driverLicence}
                    </Typography>
                  </Stack>
                  <Stack gap={1} direction="row">
                    <Typography variant="h6" fontWeight="500" whiteSpace="nowrap">
                      {t("Driver Contact")}:
                    </Typography>
                    <Typography variant="body1" whiteSpace="pre-line">
                      {studentData.vehicle.driverContact}
                    </Typography>
                  </Stack>
                </ResponsiveGrid>
              </ResponsiveGrid>
            </Stack>
            {/* ===== Pickup Point Timeline ===== */}
            <Stack gap={2}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h5">{t("Pickup Point List")}</Typography>

                {/* Navigation Buttons */}
                <Stack direction="row" gap={1}>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <IconButton
                      onClick={handlePrevious}
                      disabled={!canGoPrevious}
                      sx={{
                        backgroundColor: canGoPrevious ? "#4E99AD" : "#e0e0e0",
                        color: canGoPrevious ? "white" : "#bdbdbd",
                        "&:hover": {
                          backgroundColor: canGoPrevious ? "#4E99AD" : "#e0e0e0"
                        },
                        "&:disabled": {
                          color: "#bdbdbd"
                        },
                        borderRadius: "12px",
                        width: "48px",
                        height: "48px",
                        boxShadow: canGoPrevious ? "0 4px 12px rgba(78, 153, 173, 0.3)" : "none"
                      }}
                    >
                      <MdChevronLeft size={28} />
                    </IconButton>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <IconButton
                      onClick={handleNext}
                      disabled={!canGoNext}
                      sx={{
                        backgroundColor: canGoNext ? "#4E99AD" : "#e0e0e0",
                        color: canGoNext ? "white" : "#bdbdbd",
                        "&:hover": {
                          backgroundColor: canGoNext ? "#4E99AD" : "#e0e0e0"
                        },
                        "&:disabled": {
                          color: "#bdbdbd"
                        },
                        borderRadius: "12px",
                        width: "48px",
                        height: "48px",
                        boxShadow: canGoNext ? "0 4px 12px rgba(78, 153, 173, 0.3)" : "none"
                      }}
                    >
                      <MdChevronRight size={28} />
                    </IconButton>
                  </motion.div>
                </Stack>
              </Stack>

              {/* Timeline Container */}
              <Box
                sx={{
                  position: "relative",
                  minHeight: "350px",
                  overflow: "visible",
                  px: 2,
                  py: 3
                }}
              >
                {/* Timeline Background Line */}
                {/* <Box
                  sx={{
                    position: "absolute",
                    top: "50%",
                    left: "5%",
                    right: "5%",
                    height: "4px",
                    backgroundColor: "#e5e5e5",
                    borderRadius: "2px",
                    transform: "translateY(-50%)",
                    zIndex: 1
                  }}
                /> */}

                {/* Timeline Items Container */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentPage}
                    initial={{
                      opacity: 0,
                      x: animationDirection === "left" ? 50 : -50
                    }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{
                      opacity: 0,
                      x: animationDirection === "left" ? -50 : 50
                    }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    style={{
                      position: "relative",
                      height: "350px",
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: "5%",
                      paddingRight: "5%"
                    }}
                  >
                    {getCurrentPageItems().map((item, pageIndex) => {
                      const globalIndex = getStartIndex(currentPage) + pageIndex;
                      const isCurrent = globalIndex === 1;
                      const isCompleted = true;
                      const isAlternate = globalIndex % 2 === 1; // Alternate positioning based on global index

                      return (
                        <Box
                          key={item.id}
                          sx={{
                            position: "relative",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            flex: 1,
                            maxWidth: "25%",
                            "&::after": {
                              content: '""',
                              position: "absolute",
                              top: "50%",
                              left: "50%",
                              width: "100%",
                              height: "5px",
                              backgroundColor: "#e5e5e5",
                              transform: "translate(-50%, -50%)"
                            }
                          }}
                        >
                          {/* Information Card */}
                          <Card
                            sx={{
                              position: "absolute",
                              ...(isAlternate ? { top: "60px" } : { bottom: "calc(100% - -40px)" }),
                              left: "50%",
                              transform: "translateX(-50%)",
                              p: 2,
                              width: "220px",
                              backgroundColor: isCurrent ? "#f1f8e9" : "#ffffff",
                              border: isCurrent ? "2px solid #8bc34a" : "1px solid #e5e5e5",
                              borderRadius: "12px",
                              boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                              zIndex: 3
                            }}
                          >
                            <Stack gap={1.5} alignItems="flex-start">
                              <Typography
                                variant="h6"
                                fontWeight="600"
                                sx={{
                                  color: isCurrent ? "#2e7d32" : "#333",
                                  fontSize: "1rem",
                                  textAlign: "left",
                                  width: "100%"
                                }}
                              >
                                {item["pickup_point."]?.name}
                              </Typography>
                              <Stack gap={0.5} width="100%">
                                <Typography
                                  variant="body2"
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.5,
                                    color: "#666",
                                    fontSize: "0.85rem"
                                  }}
                                >
                                  🚗 Distance (km): {item.distance_km}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.5,
                                    color: "#666",
                                    fontSize: "0.85rem"
                                  }}
                                >
                                  🕐 Pickup Time:{" "}
                                  {new Date(`2000-01-01T${item.pickup_time}`).toLocaleTimeString("en-US", {
                                    hour: "numeric",
                                    minute: "2-digit",
                                    hour12: true
                                  })}
                                </Typography>
                              </Stack>
                            </Stack>
                          </Card>

                          {/* Connector Line */}
                          <Box
                            sx={{
                              position: "absolute",
                              left: "50%",
                              top: isAlternate ? "10px" : "calc(-100% - 25px)",
                              width: "2px",
                              height: "50px",
                              backgroundColor: isCurrent ? "#8bc34a" : "#d0d0d0",
                              transform: "translateX(-50%)",
                              zIndex: 2
                            }}
                          />

                          {/* Timeline Marker */}
                          <Box
                            sx={{
                              width: "20px",
                              height: "20px",
                              borderRadius: "50%",
                              backgroundColor: isCurrent ? "#8bc34a" : isCompleted ? "#ff9800" : "#e0e0e0",
                              border: "3px solid white",
                              boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                              zIndex: 4,
                              position: "relative"
                            }}
                          />
                        </Box>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>

                {/* Page Indicator Dots */}
                {totalPages > 1 && (
                  <Stack
                    direction="row"
                    justifyContent="center"
                    gap={1}
                    sx={{
                      position: "absolute",
                      bottom: "10px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      zIndex: 5
                    }}
                  >
                    {Array.from({ length: totalPages }, (_, index) => (
                      <Box
                        key={index}
                        onClick={() => {
                          setAnimationDirection(index > currentPage ? "left" : "right");
                          setCurrentPage(index);
                        }}
                        sx={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          backgroundColor: index === currentPage ? "#4E99AD" : "#d0d0d0",
                          cursor: "pointer",
                          transition: "all 0.2s ease",
                          "&:hover": {
                            backgroundColor: index === currentPage ? "#4E99AD" : "#bdbdbd"
                          }
                        }}
                      />
                    ))}
                  </Stack>
                )}
              </Box>
            </Stack>
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
};

export default TransportRoutes;
