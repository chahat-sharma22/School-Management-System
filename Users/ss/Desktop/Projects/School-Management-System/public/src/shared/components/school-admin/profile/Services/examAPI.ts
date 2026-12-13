import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

// Define interfaces for the exam data structure
interface Subject {
  id: number;
  name: string;
}

interface ExamResultLine {
  id: number;
  min_marks: number;
  max_marks: number;
  marks: number;
  status: string;
  subject: Subject;
}

interface ExamResult {
  id: number;
  result: string;
  grand_total: number;
  percent: number;
  rank: number;
  lines: ExamResultLine[];
  exam: {
    id: number;
    name: string;
  };
}

interface ExamData {
  results: ExamResult[];
}

export const useExamData = () => {
  const [examData, setExamData] = useState<ExamData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  // Determine student ID based on role and params
  const getStudentId = () => {
    const role = searchParams.get('role');
    const id = searchParams.get('id');
    if (role === 'student' && id) {
      return Number(id);
    }
    return Number(localStorage.getItem("studentId")) || Number(localStorage.getItem("student"));
  };

  // API payload for fetching exam data
  const apiPayload = {
    jsonrpc: "2.0",
    method: "model.school.result.search_read",
    id: 1,
    params: [
      [
        ["student.id", "=", getStudentId()],
        ["exam.publish_result", "=", true]
      ],
      0,
      null,
      null,
      [
        "exam.name",
        "grand_total",
        "percent",
        "rank",
        "result",
        "lines.subject.name",
        "lines.marks",
        "lines.max_marks",
        "lines.min_marks",
        "lines.status"
      ],
      {}
    ]
  };

  // Fetch exam data from API
  const fetchExamData = async () => {
    try {
      setLoading(true);
      setError(null);
      const json = await trytonApiCall(apiPayload);
      
      if (json && json.length > 0) {
        const data: ExamData = {
          results: json.map((result: any) => ({
            id: result.id,
            result: result.result,
            grand_total: result.grand_total,
            percent: result.percent,
            rank: result.rank,
            exam: {
              id: result["exam."].id,
              name: result["exam."].name
            },
            lines: result["lines."].map((line: any) => ({
              id: line.id,
              min_marks: line.min_marks,
              max_marks: line.max_marks,
              marks: line.marks,
              status: line.status,
              subject: {
                id: line["subject."].id,
                name: line["subject."].name
              }
            }))
          }))
        };
        setExamData(data);
      } else {
        setExamData(null);
      }
    } catch (err) {
      console.error("Error fetching exam data:", err);
      setError("Failed to fetch exam data");
      setExamData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamData();
  }, [searchParams]);

  // Refetch function to manually refresh data
  const refetch = () => fetchExamData();

  return {
    examData,
    loading,
    error,
    refetch
  };
};