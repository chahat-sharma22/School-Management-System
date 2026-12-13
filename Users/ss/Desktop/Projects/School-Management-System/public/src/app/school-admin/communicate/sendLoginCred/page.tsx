"use client";

import React, { useState, useEffect } from "react";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@mui/material";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import axios from "axios";
import { trytonApiCall } from "@/lib/utils";

interface Class {
    id: number;
    name: string;
}

interface Section {
    id: number;
    name: string;
}

interface Student {
    id: number;
    admission_no: string;
    name: string;
    class_name: string;
    dob: string;
    gender: string;
    mobile: string;
}

const SendLoginCred: React.FC = () => {
    const [selectedClass, setSelectedClass] = useState("");
    const [selectedSection, setSelectedSection] = useState("");
    const [classes, setClasses] = useState<Class[]>([]);
    const [sections, setSections] = useState<Section[]>([]);
    const [students, setStudents] = useState<Student[]>([]);
    const [selectedStudents, setSelectedStudents] = useState<number[]>([]);
    const [selectAll, setSelectAll] = useState(false);
    const [messageTo, setMessageTo] = useState("Both");
    const [notificationType, setNotificationType] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [classLoading, setClassLoading] = useState(false);
    const [sectionLoading, setSectionLoading] = useState(false);

    const fallbackClasses = [
        { id: 1, name: "Class 1" },
        { id: 2, name: "Class 2" }
    ];
    const fallbackSections = [
        { id: 1, name: "A" },
        { id: 2, name: "B" }
    ];

    const formatDob = (dob: any): string => {
        if (dob && dob.__class__ === 'date' && dob.year && dob.month && dob.day) {
            const date = new Date(dob.year, dob.month - 1, dob.day);
            return date.toLocaleDateString('en-GB'); // Format: DD/MM/YYYY
        }
        return '';
    };

    const loadClasses = async () => {
        setClassLoading(true);
        try {
            const classesResponse = await trytonApiCall({
                jsonrpc: "2.0",
                method: "model.school.class.search_read",
                // id: 101,
                params: [[], 0, null, null, ["id", "name"], {}]
            });
            if (classesResponse.error) throw new Error(classesResponse.error.message);
            if (Array.isArray(classesResponse) && classesResponse.length > 0) {
                setClasses(classesResponse);
                setSelectedClass(classesResponse[0].id.toString());
            } else {
                console.warn("No classes found");
                setClasses(fallbackClasses);
                setSelectedClass(fallbackClasses[0].id.toString());
            }
        } catch (e: any) {
            console.error("Error loading classes:", e);
            setClasses(fallbackClasses);
            setSelectedClass(fallbackClasses[0].id.toString());
        } finally {
            setClassLoading(false);
        }
    };

    useEffect(() => {
        if (selectedClass) {
            const loadSections = async () => {
                setSectionLoading(true);
                try {
                    const idsRes = await trytonApiCall({
                        jsonrpc: "2.0",
                        method: "model.school.class-section.search",
                        id: 102,
                        params: [[["class_", "=", Number(selectedClass)]], 0, null, null, {}]
                    });
                    if (idsRes.error) throw new Error(idsRes.error.message);
                    const ids = Array.isArray(idsRes) ? idsRes : [];
                    if (ids.length > 0) {
                        const detailsRes = await trytonApiCall({
                            jsonrpc: "2.0",
                            method: "model.school.class-section.read",
                            // id: 103,
                            params: [ids, ["section", "section.name"], {}]
                        });
                        if (detailsRes.error) throw new Error(detailsRes.error.message);
                        const details = Array.isArray(detailsRes) ? detailsRes : [];
                        const uniqueSections = Array.from(
                            new Map(
                                details.map((cs: any) => [
                                    cs.section,
                                    { id: cs.section, name: cs["section."].name || cs.section || "" }
                                ])
                            ).values()
                        ) as Section[];
                        if (uniqueSections.length > 0) {
                            setSections(uniqueSections);
                            setSelectedSection(uniqueSections[0].id.toString());
                        } else {
                            console.warn("No sections found for class:", selectedClass);
                            setSections(fallbackSections);
                            setSelectedSection(fallbackSections[0].id.toString());
                        }
                    } else {
                        console.warn("No section IDs found for class:", selectedClass);
                        setSections(fallbackSections);
                        setSelectedSection(fallbackSections[0].id.toString());
                    }
                } catch (e: any) {
                    console.error("Error fetching sections:", e);
                    setSections(fallbackSections);
                    setSelectedSection(fallbackSections[0].id.toString());
                } finally {
                    setSectionLoading(false);
                }
            };
            loadSections();
        } else {
            setSections([]);
            setSelectedSection("");
        }
    }, [selectedClass]);

    useEffect(() => {
        loadClasses();
    }, []);


    const handleSearch = async () => {
        if (!selectedClass || !selectedSection) {
            toast.error("Please select class and section");
            return;
        }
        setLoading(true);
        try {
            let domain = [
                ["class_sections.class_", "=", Number(selectedClass)],
                ["class_sections.section", "=", Number(selectedSection)],
            ];
            if (searchQuery) {
                domain = domain.concat( ["first_name", "ilike", `%${searchQuery}%`], ["last_name", "ilike", `%${searchQuery}%`]);
            }
            const result = await trytonApiCall({
                jsonrpc: "2.0",
                method: "model.school.student.search_read",
                params: [
                    [domain],
                    0,
                    null,
                    null,
                    [
                        "id",
                        "admission_no",
                        "first_name",
                        "last_name",
                        "roll_number",
                        "class_",
                        "section",
                        "gender",
                        "date_of_birth",
                        "category",
                        "mobile_number",
                        "status",
                        "email",
                    ],
                    {}
                ],
                // id: 104,
            });
            const className = classes.find(c => c.id === Number(selectedClass))?.name || '';
            const sectionName = sections.find(s => s.id === Number(selectedSection))?.name || '';
            const displayClassName = `${className}(${sectionName})`;
            const studentList = Array.isArray(result)
                ? result.map((s: any) => ({
                    id: s.id,
                    admission_no: s.admission_no,
                    name: `${s.first_name} ${s.last_name || ""}`.trim(),
                    class_name: displayClassName,
                    dob: formatDob(s.date_of_birth),
                    gender: s.gender,
                    mobile: s.mobile_number || '',
                }))
                : [];
            setStudents(studentList);
        } catch (err: any) {
            console.error("Failed to fetch students:", err);
            toast.error(`Failed to fetch students: ${err.message || "Unknown error"}`);
        } finally {
            setLoading(false);
        }
    };

    const toggleSelectAll = () => {
        setSelectAll(!selectAll);
        if (!selectAll) {
            setSelectedStudents(students.map((s) => s.id));
        } else {
            setSelectedStudents([]);
        }
    };

    const toggleStudentSelect = (id: number) => {
        if (selectedStudents.includes(id)) {
            setSelectedStudents(selectedStudents.filter((s) => s !== id));
            setSelectAll(false);
        } else {
            setSelectedStudents([...selectedStudents, id]);
            if (selectedStudents.length + 1 === students.length) {
                setSelectAll(true);
            }
        }
    };

    const handleSubmit = async () => {
        if (selectedStudents.length === 0) {
            toast.error("Please select at least one student");
            return;
        }
        if (!notificationType) {
            toast.error("Please select notification type");
            return;
        }
        setLoading(true);
        try {
            const payload = {
                id: localStorage.getItem('userId'),
                student_ids: selectedStudents,
                message_to: messageTo.toLowerCase(),
                notification_type: notificationType.toLowerCase(),
            };
            const response = await axios.post(
                `${process.env.NEXT_PUBLIC_BASE_URL}/api/communication/send-login-credentials`,
                payload,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Session ${localStorage.getItem('authToken')}`,
                    },
                }
            );
            toast.success("Login credentials sent successfully");
        } catch (err: any) {
            console.error("Failed to send login credentials:", err);
            toast.error(`Failed to send login credentials: ${err.response?.data?.message || err.message || "Unknown error"}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-4">
            <h1 className="text-xl font-semibold text-gray-900">Send Login Credentials</h1>

            <div className="space-y-4">
                <div className="text-sm font-medium text-gray-700">Select Criteria</div>
                <div className="flex items-end gap-4">
                    <FormField label="Class" required className="flex-1">
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded text-sm"
                            disabled={classLoading || loading}
                        >
                            <option value="">Select Class</option>
                            {classes.map((cls) => (
                                <option key={cls.id} value={cls.id.toString()}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                    </FormField>
                    <FormField label="Section" className="flex-1">
                        <select
                            value={selectedSection}
                            onChange={(e) => setSelectedSection(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded text-sm"
                            disabled={sectionLoading || loading || !selectedClass}
                        >
                            <option value="">Select Section</option>
                            {sections.map((sec) => (
                                <option key={sec.id} value={sec.id.toString()}>
                                    {sec.name}
                                </option>
                            ))}
                        </select>
                    </FormField>
                    <Button
                        onClick={handleSearch}
                        className="px-4 py-2 bg-blue-800 text-white rounded hover:bg-blue-900 text-sm"
                        disabled={loading}
                    >
                        Search
                    </Button>
                </div>
            </div>

            {students.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                checked={selectAll}
                                onChange={toggleSelectAll}
                                size="small"
                                disabled={loading}
                            />
                            <span className="text-sm text-gray-700">Select All</span>
                        </div>
                        <FormField label="Message To" required className="w-40">
                            <select
                                value={messageTo}
                                onChange={(e) => setMessageTo(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded text-sm"
                                disabled={loading}
                            >
                                <option>Both</option>
                                <option>Student</option>
                                <option>Parent</option>
                            </select>
                        </FormField>
                        <FormField label="Notification Type" required className="w-40">
                            <select
                                value={notificationType}
                                onChange={(e) => setNotificationType(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded text-sm"
                                disabled={loading}
                            >
                                <option value="">Select</option>
                                <option>Email</option>
                                <option>App</option>
                            </select>
                        </FormField>
                    </div>

                    <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search..."
                        className="w-full p-2 border border-gray-300 rounded text-sm"
                        disabled={loading}
                    />

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-xs">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="p-2 text-left">#</th>
                                    <th className="p-2 text-left">Admission No.</th>
                                    <th className="p-2 text-left">Student Name</th>
                                    <th className="p-2 text-left">Class</th>
                                    <th className="p-2 text-left">Date Of Birth</th>
                                    <th className="p-2 text-left">Gender</th>
                                    <th className="p-2 text-left">Mobile Number</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((student, index) => (
                                    <tr key={student.id} className="border-b hover:bg-gray-50">
                                        <td className="p-2">
                                            <Checkbox
                                                checked={selectedStudents.includes(student.id)}
                                                onChange={() => toggleStudentSelect(student.id)}
                                                size="small"
                                                disabled={loading}
                                            />
                                        </td>
                                        <td className="p-2">{student.admission_no}</td>
                                        <td className="p-2 text-blue-600">{student.name}</td>
                                        <td className="p-2">{student.class_name}</td>
                                        <td className="p-2">{student.dob}</td>
                                        <td className="p-2">{student.gender}</td>
                                        <td className="p-2">{student.mobile}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex justify-between items-center text-sm text-gray-600">
                        <span>Records 1 to {students.length} of {students.length}</span>
                        <Button
                            onClick={handleSubmit}
                            className="px-4 py-2 bg-blue-800 text-white rounded hover:bg-blue-900"
                            disabled={loading}
                        >
                            Send
                        </Button>
                    </div>
                </div>
            )}

            {loading && <div className="text-center py-4 text-gray-500">Loading...</div>}
        </Stack>
    );
};

export default SendLoginCred;