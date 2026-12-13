"use client";

import React, { useEffect, useState } from "react";
import { FormField } from "@/components/forms/FormField";
import FormInput from "@/shared/core/FormInput";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { MdDirectionsBus } from "react-icons/md";
import { routeList } from "@/lib/api/transport/route";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { getPickupPointsAndVehicleByRoute, getTransportReport } from "@/lib/api/report/transport";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

interface TransportStudent {
  classSection: string;
  admissionNo: string;
  studentName: string;
  mobileNumber: string;
  fatherName: string;
  routeTitle: string;
  vehicleNumber: string;
  pickupPoint: string;
  driverName: string;
  driverContact: string;
}

const TransportStudentReport = () => {
  const { t } = useTranslation();
  const [classOptions, setClassOptions] = useState<
    { label: string; value: number; sections: {}[] }[]
  >([]);
  const [sectionOptions, setSectionOptions] = useState<
    { label: string; value: number }[]
  >([]);
  const [routeOptions, setRouteOptions] = useState<
    { label: string; value: number }[]
  >([]);
  const [pickupPointOptions, setPickupPointOptions] = useState<
    { label: string; value: number }[]
  >([]);
  const [vehicleOptions, setVehicleOptions] = useState<
    { label: string; value: number }[]
  >([]);

  const [selectedClass, setSelectedClass] = useState<number | "">("");
  const [selectedSection, setSelectedSection] = useState<number | "">("");
  const [selectedRoute, setSelectedRoute] = useState<number | "">("");
  const [selectedPickupPoint, setSelectedPickupPoint] = useState<number | "">("");
  const [selectedVehicle, setSelectedVehicle] = useState<number | "">("");
  const [transportStudents, setTransportStudents] = useState<any[]>([]);
  const [searchMade, setSearchMade] = useState({
      isClassEmpty: false,
      isSectionEmpty: false,
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const tableRef = React.useRef<HTMLDivElement>(null);

  // Fetch class and Route data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const classes = await fetchClasses();
        const mappedClasses =
          classes?.map((cls: any) => ({
            label: cls.name,
            value: cls.id,
            sections: cls.sections || [],
          })) || [];
        setClassOptions(mappedClasses);

        const transportStudent = await routeList();
        const mappedTransportStudent =
          transportStudent.result?.map((student: any) => ({
            label: student.name,
            value: student.id,
          })) || [];
        setRouteOptions(mappedTransportStudent);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (!selectedClass || !selectedSection) return;
        searchHandler();
    },1000)
    return () => clearTimeout(delayDebounce);
  }, [search]);

  // Fetch sections for selected class
  const getSection = async (classId: any) => {
    setSelectedClass(classId);
    const sections = await fetchSections([classId]);
    const mappedSection =
      sections?.[0]?.["sections."]?.map((s: any) => ({
        label: s.name,
        value: s.id,
      })) || [];
    setSectionOptions(mappedSection);
  };

  // Handle search click
  const searchHandler = () => {

  const getTransportStudentList = async () => {
    // if (!selectedClass) {
    //   toast.custom((t) => (
    //     <Toast
    //       type="error"
    //       message="Unable to search Student Transport!"
    //       subText="Please select a class and section to proceed."
    //     />
    //   ));
    //   setSearchMade({ isClassEmpty: true, isSectionEmpty: false });
    //   return;
    // } else if (!selectedSection) {
    //   toast.custom((t) => (
    //     <Toast
    //       type="error"
    //       message="Unable to search Student Transport!"
    //       subText="Please select a section to proceed."
    //     />
    //   ));
    //   setSearchMade({ isClassEmpty: false, isSectionEmpty: true });
    //   return;
    // } else {
      setSearchMade({ isClassEmpty: false, isSectionEmpty: false });
    // }
        try {
        const transportStudentsList = await getTransportReport(
            selectedClass || null,
            selectedSection || null,
            selectedRoute || null,
            selectedPickupPoint || null,
            selectedVehicle || null,
            currentPage || null,
            pageSize || null,
            search.trim() || ""
        );
        if (transportStudentsList.total_count === 0) {
          toast.custom((toastId) => (
            <Toast
              type="info"
              message={t("transport.report.toast.noStudents")}
              subText={t("transport.report.toast.tryAdjusting")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }

        const mappedTransportStudents = (transportStudentsList.data || []).map((student: any) => ({
          admissionNo: student.admission_no || "N/A",
          classSection: student.class || "N/A",
          studentName: student.student_name || "N/A",
          mobileNumber: student.mobile_number || "N/A",
          fatherName: student.father_name || "N/A",
          routeTitle: student.route_title || "N/A",
          vehicleNumber: student.vehicle_number || "N/A",
          pickupPoint: student.pickup_point || "N/A",
          driverName: student.driver_name || "N/A",
          driverContact: student.driver_contact || "N/A",
        }))
        setTransportStudents(mappedTransportStudents);
        setTotalItems(transportStudentsList.total_count || 0);
        } catch (error) {
        console.error("Error fetching transport student list:", error);
        }
    };

    getTransportStudentList();
    };

    const columns: Column <TransportStudent>[] = [
      { header: t("transport.report.table.classSection"), accessor: "classSection" },
      { header: t("transport.report.table.admissionNo"), accessor: "admissionNo" },
      { header: t("transport.report.table.studentName"), accessor: "studentName" },
      { header: t("transport.report.table.mobileNumber"), accessor: "mobileNumber" },
      { header: t("transport.report.table.fatherName"), accessor: "fatherName" },
      { header: t("transport.report.table.routeTitle"), accessor: "routeTitle" },
      { header: t("transport.report.table.vehicleNumber"), accessor: "vehicleNumber" },
      { header: t("transport.report.table.pickupPoint"), accessor: "pickupPoint" },
      { header: t("transport.report.table.driverName"), accessor: "driverName" },
      { header: t("transport.report.table.driverContact"), accessor: "driverContact" }
    ]

    const handleSearchChange = (event: any) => {
      // if( !searchMade.isClassEmpty && !searchMade.isSectionEmpty ) {
        setSearch(event.target.value);
      // } else {
      //   toast.custom((t) => (
      //     <Toast
      //       type="error"
      //       message="Unable to search Student Transport!"
      //       subText="Please select class and section to proceed."
      //     />
      //   ));
      // }
    }
    const searchHandlerWithPage = (page: number, size: number) => {
      if (!selectedClass || !selectedSection) return;

      const getTransportStudentList = async () => {
        setLoading(true);
        try {
          const transportStudentsList = await getTransportReport(
            selectedClass || null,
            selectedSection || null,
            selectedRoute || null,
            selectedPickupPoint || null,
            selectedVehicle || null,
            page || 1,
            size || 10,
            search.trim() || ""
          );

          const mappedTransportStudents = (transportStudentsList.data || []).map((student: any) => ({
            admissionNo: student.admission_no || "N/A",
            classSection: student.class || "N/A",
            studentName: student.student_name || "N/A",
            mobileNumber: student.mobile_number || "N/A",
            fatherName: student.father_name || "N/A",
            routeTitle: student.route_title || "N/A",
            vehicleNumber: student.vehicle_number || "N/A",
            pickupPoint: student.pickup_point || "N/A",
            driverName: student.driver_name || "N/A",
            driverContact: student.driver_contact || "N/A",
          }));

          setTransportStudents(mappedTransportStudents);
          setTotalItems(transportStudentsList.total_count || 0);
          setCurrentPage(page);
        } catch (error) {
          console.error("Error fetching transport student list:", error);
        } finally {
          setLoading(false);
        }
      };

      getTransportStudentList();
    };

    const buildExportFilters = (search: string): any[] => {
    const filters: any[] = [];

    if (selectedClass) {
      filters.push(["class_id", "=", Number(selectedClass)])
    }
    if(selectedSection) {
      filters.push(["section_id", "=", Number(selectedSection)])
    }
    if(selectedRoute) {
      filters.push(["route_id", "=", Number(selectedRoute)])
    }
    if (selectedPickupPoint) {
      filters.push(["pickup_point_id", "=", Number(selectedPickupPoint)])
    }
    if (selectedVehicle) {
      filters.push(["vehicle_id", "=", Number(selectedVehicle)])
    }
    if(search) {
      filters.push(["search_text", "=", String(search)])
    }
  
    return filters;
  };

  async function getPickupPointAndVehicle(event: any) {
    try {
      setSelectedRoute(event);

      const response = await getPickupPointsAndVehicleByRoute(event);

      if (!response || !Array.isArray(response) || response.length === 0) {
        console.warn("No route data found");
        return;
      }

      // Get first route object
      const routeData = response[0];

      // Because your API keys have dots in their names
      const pickupPoints = routeData["route_pickup_points."] || [];
      const vehicles = routeData["vehicle_assignments."] || [];

      // Optionally store them in state
      const mappedPickupPoints = pickupPoints.map((point: any) => ({
        label: point?.["pickup_point."]?.name,
        value: point?.["pickup_point."]?.id || 0,
      }));
      setPickupPointOptions(mappedPickupPoints);
      
      const mappedVehicles = vehicles.map((vehicle: any) => ({
        label: vehicle?.["vehicle."]?.vehicle_model,
        value: vehicle?.["vehicle."]?.id,
      }));
      setVehicleOptions(mappedVehicles);
    } catch (error) {
      console.error("Error fetching pickup points and vehicles:", error);
    }
  }

  return (
    <>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full mb-4">
        <div className="flex items-center">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <MdDirectionsBus size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("transport.report.form.title")}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          {/* Select Class */}
          <FormField label={t("transport.report.form.selectClass")} className="flex-1">
            <FormInput
              type="select"
              name="selectClass"
              value={selectedClass}
              onChange={(value) => getSection(value)}
              placeholder={t("transport.report.form.selectClass")}
              options={classOptions}
            />
            {/* {searchMade.isClassEmpty &&
            <div className="text-red-500 text-xs mt-1">Class is required</div>
            } */}
          </FormField>

          {/* Select Section */}
          <FormField label={t("transport.report.form.selectSection")} className="flex-1">
            <FormInput
              type="select"
              name="selectSection"
              value={selectedSection}
              onChange={(value: any) => setSelectedSection(value)}
              placeholder={t("transport.report.form.selectSection")}
              options={sectionOptions}
            />
            {/* {searchMade.isSectionEmpty &&
            <div className="text-red-500 text-xs mt-1">Section is required</div>
            } */}
          </FormField>

          {/* Select Route */}
          <FormField label={t("transport.report.form.selectRoute")} className="flex-1">
            <FormInput
              type="select"
              name="selectRoute"
              value={selectedRoute}
              onChange={(value: any) => getPickupPointAndVehicle(value)}
              placeholder={t("transport.report.form.selectRoute")}
              options={routeOptions}
            />
          </FormField>

          {/* Select Pickup Point */}
          <FormField label={t("transport.report.form.selectPickupPoint")} className="flex-1">
            <FormInput
              type="select"
              name="selectPickupPoint"
              value={selectedPickupPoint}
              onChange={(value: any) => setSelectedPickupPoint(value)}
              placeholder={t("transport.report.form.selectPickupPoint")}
              options={pickupPointOptions}
            />
          </FormField>

          {/* Select Vehicle */}
          <FormField label={t("transport.report.form.selectVehicle")} className="flex-1">
            <FormInput
              type="select"
              name="selectVehicle"
              value={selectedVehicle}
              onChange={(value: any) => setSelectedVehicle(value)}
              placeholder={t("transport.report.form.selectVehicle")}
              options={vehicleOptions}
            />
          </FormField>
        </div>

        <div className="flex items-center justify-end mt-4">
          <button
            className="bg-[#4E99AD] flex justify-end text-white px-4 py-1.5 rounded hover:bg-[#4E99AD]"
            type="button"
            onClick={searchHandler}
          >
            {t("transport.report.form.search")}
          </button>
        </div>
      </section>

<section className="mt-4 max-w-screen-2xl w-full">
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    {/* Header */}
    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
      {/* Left: Icon + Title + Subtitle */}
      <div className="flex items-center gap-3">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
          <MdDirectionsBus size={28} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t("transport.report.list.title")}
          </h2>
          <p className="text-[12.5px] text-gray-400">{t("transport.report.list.subtitle")}</p>
        </div>
      </div>

      {/* Right: Search + Export */}
      <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
        <Input
          placeholder={t("transport.report.list.searchPlaceholder")}
          value={search}
          onChange={handleSearchChange}
          className="w-full h-10 placeholder:text-gray-400/60 placeholder:font-normal"
        />
        <ExportMenu
          model="school.student.transport.reports"
          userId={Number(localStorage.getItem('userId')) || 1}
          fields={[]}
          fileName="Transport Students"
          options={['csv', 'excel', 'pdf', 'print']}
          tableRef={tableRef}
          filters={buildExportFilters(search)}
          disabled={loading || totalItems === 0}
          customMethod="get_student_transport_report"
        />
      </div>
    </div>

    {/* Table */}
    <div ref={tableRef} className="table-print-container">
      <CommonTable
        columns={columns}
        data={transportStudents}
        loading={loading}
        loadingText={t("transport.report.list.loading")}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={(page) => {
          setCurrentPage(page);
          searchHandlerWithPage(page, pageSize);
        }}
        onPageSizeChange={(size) => {
          setPageSize(size);
          searchHandlerWithPage(1, size);
        }}
        key={`transport-report-table-${transportStudents.length}`}
      />
    </div>
  </div>
</section>

    </>
  );
};

export default TransportStudentReport;
