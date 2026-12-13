"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { fetchExamResultsforStudents } from "@/lib/api/examination/exam-results";
import { useTranslation } from "react-i18next";

const ExamResultsPage = () => {
    const { t } = useTranslation();
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const student = localStorage.getItem("student");
                const res = await fetchExamResultsforStudents({
                    sessionId: 8,
                    studentId: Number(student),
                });
                setResults(res);
            } catch (e: any) {
                console.error(e);
                toast.custom((toastId) => (
                    <Toast
                        type="error"
                        message={t("examination.examResult.toast.fetchFailed")}
                        subText={e.message}
                        onClose={() => toast.dismiss(toastId.id)}
                    />
                ));
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const getDivision = (percent: number) => {
        if (percent >= 60) return t("examination.examResult.divisionFirst");
        if (percent >= 45) return t("examination.examResult.divisionSecond");
        if (percent >= 33) return t("examination.examResult.divisionThird");
        return t("examination.examResult.divisionFail");
    };

    return (
        <Stack gap={6}>
            <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="12" fill="#4E99AD" fillOpacity="0.15" />
                            <path
                                d="M12 13.5c2.485 0 4.5-2.015 4.5-4.5S14.485 4.5 12 4.5 7.5 6.515 7.5 9s2.015 4.5 4.5 4.5Zm0 1.5c-2.97 0-9 1.485-9 4.5V21h18v-1.5c0-3.015-6.03-4.5-9-4.5Z"
                                fill="#4E99AD"
                            />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-medium text-gray-800">{t("examination.examResult.title")}</h2>
                </div>
                {loading ? (
                    <div className="text-center py-10">{t("examination.examResult.loading")}</div>
                ) : results.length === 0 ? (
                    <div className="text-center py-10 text-gray-500">{t("examination.examResult.noResultsFound")}</div>
                ) : (
                    <div className="grid grid-cols-1 gap-6">
                        {results.map((res) => {
                            const totalObtained = res["lines."].reduce((acc: number, l: any) => acc + l.marks, 0);
                            const grandTotal = res["lines."].reduce((acc: number, l: any) => acc + l.max_marks, 0);
                            const percent = res.percent || (totalObtained / grandTotal) * 100;
                            const division = getDivision(percent);

                            return (
                                <div
                                    key={res.id}
                                    className="border border-gray-200 rounded-lg shadow-sm p-4 bg-white"
                                >
                                    <div className="bg-[#4E99AD] p-2 rounded text-white font-medium mb-4">
                                        {res["exam."].name}
                                    </div>

                                    <table className="w-full text-sm border-collapse mb-4">
                                        <thead>
                                            <tr className="bg-gray-50">
                                                <th className="border px-2 py-1 text-left">{t("examination.examResult.table.subject")}</th>
                                                <th className="border px-2 py-1 text-right">{t("examination.examResult.table.maxMarks")}</th>
                                                <th className="border px-2 py-1 text-right">{t("examination.examResult.table.minMarks")}</th>
                                                <th className="border px-2 py-1 text-right">{t("examination.examResult.table.marksObtained")}</th>
                                                <th className="border px-2 py-1 text-center">{t("examination.examResult.table.result")}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {res["lines."].map((line: any) => (
                                                <tr key={line.id} className="even:bg-gray-50">
                                                    <td className="border px-2 py-1">{line["subject."].name}</td>
                                                    <td className="border px-2 py-1 text-right">{line.max_marks}</td>
                                                    <td className="border px-2 py-1 text-right">{line.min_marks}</td>
                                                    <td className="border px-2 py-1 text-right">{line.marks}</td>
                                                    <td className="border px-2 py-1 text-center font-medium">
                                                        <span className={line.status === "pass" ? "text-green-700" : "text-red-700"}>
                                                            {line.status.charAt(0).toUpperCase() + line.status.slice(1)}
                                                        </span>
                                                    </td>

                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    <div className="flex justify-between text-sm font-medium mt-1">
                                        <span>{t("examination.examResult.percentage")}: {percent.toFixed(2)}%</span>
                                        <span>{t("examination.examResult.rank")}: {res.rank}</span>
                                        <span>
                                            {t("examination.examResult.result")}:{" "}
                                            <span
                                                className={`px-2 py-0.5 rounded text-white ${res.result === "pass" ? "bg-green-600" : "bg-red-600"
                                                    }`}
                                            >
                                                {res.result.charAt(0).toUpperCase() + res.result.slice(1)}
                                            </span>
                                        </span>
                                        <span>{t("examination.examResult.division")}: {division}</span>
                                        <span>{t("examination.examResult.grandTotal")}: {grandTotal}</span>
                                        <span>{t("examination.examResult.totalObtainMarks")}: {totalObtained}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </Stack>
    );
};

export default ExamResultsPage;
