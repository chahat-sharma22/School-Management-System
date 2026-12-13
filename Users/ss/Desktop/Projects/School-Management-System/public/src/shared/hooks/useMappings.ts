"use client";

import { useEffect, useState } from "react";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { fetchFeeTypes } from "@/lib/api/fees-payment";

export function useMappings() {
  const [classMap, setClassMap] = useState<Record<number, string>>({});
  const [sectionMap, setSectionMap] = useState<Record<number, string>>({});
  const [feeTypeMap, setFeeTypeMap] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchClasses().then((res) => {
        const arr = Array.isArray(res) ? res : (res as any)?.result || [];
        const map: Record<number, string> = {};
        arr.forEach((c: any) => {
          map[c.id] = c.name;
        });
        if (mounted) setClassMap(map);
      }),
      fetchSections().then((res) => {
        let sectionsData: any[] = [];
        if (res && typeof res === "object" && "sections" in (res as any)) {
          sectionsData = (res as { sections: any[] }).sections || [];
        } else if (res && typeof res === "object" && "result" in (res as any)) {
          const result = (res as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(res)) {
          sectionsData = res as any[];
        }
        const map: Record<number, string> = {};
        sectionsData.forEach((s: any) => {
          map[s.id] = s.name;
        });
        if (mounted) setSectionMap(map);
      }),
      fetchFeeTypes().then((res) => {
        if (mounted) setFeeTypeMap(res as any);
      }),
    ]).catch(() => {
      if (mounted) setError("Failed to fetch mappings");
    });
    return () => {
      mounted = false;
    };
  }, []);

  return { classMap, sectionMap, feeTypeMap, error } as const;
}


