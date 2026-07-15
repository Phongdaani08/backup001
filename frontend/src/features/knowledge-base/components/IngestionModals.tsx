"use client";

import React, { useState, useEffect } from "react";
import { X, CheckCircle, AlertTriangle, Loader2, RefreshCw, XCircle, Clock, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SourceInfo {
  name: string;
  subtitle: string;
}

// ── 1. Pipeline Status Modal (Simulation) ────────────────────────────────────
interface PipelineStatusModalProps {
  source?: SourceInfo;
  onClose: () => void;
  onSuccess: (version: string) => void;
  onFailure: (errorMsg: string) => void;
  simulateFailureDefault?: boolean;
}

export function PipelineStatusModal({
  source,
  onClose,
  onSuccess,
  onFailure,
  simulateFailureDefault = false,
}: PipelineStatusModalProps) {
  const [step, setStep] = useState(0); // 0: Normalize, 1: Chunk, 2: Embed, 3: Index, 4: Done
  const [simulateFailure, setSimulateFailure] = useState(simulateFailureDefault);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => {
        if (prev === 1 && simulateFailure) {
          // If we want to simulate failure, fail on step 2 (Generate Vectors)
          clearInterval(timer);
          setTimeout(() => {
            onFailure("External LLM Provider rate limit exceeded. Could not generate embeddings.");
          }, 1500);
          return 2; // Move to step 2 which will show failed
        }
        if (prev >= 3) {
          clearInterval(timer);
          setTimeout(() => {
            onSuccess("v1.3");
          }, 1000);
          return 4;
        }
        return prev + 1;
      });
    }, 1500);

    return () => clearInterval(timer);
  }, [simulateFailure, onSuccess, onFailure]);

  const steps = [
    { label: "Normalize and Validate", description: "Completed" },
    { label: "Chunk Documents", description: "In Progress..." },
    { label: "Generate Dense/Sparse Vectors", description: "Pending" },
    { label: "Index to Qdrant", description: "Pending" },
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[480px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-[16px] font-bold text-gray-900 mb-1">Processing Knowledge Pipeline...</h2>
        <p className="text-[12px] text-gray-500 mb-5">{source?.name ?? "PostgreSQL"} · {source?.subtitle ?? "Sales DW"}</p>

        <div className="space-y-6 mb-6">
          {steps.map((s, idx) => {
            let status: "completed" | "active" | "pending" | "failed" = "pending";
            if (step > idx) {
              if (idx === 2 && simulateFailure && step >= 2) {
                status = "failed";
              } else {
                status = "completed";
              }
            } else if (step === idx) {
              status = "active";
            }

            return (
              <div key={idx} className="flex items-start gap-4">
                <div className="mt-0.5 shrink-0">
                  {status === "completed" && (
                    <div className="w-5 h-5 rounded-full bg-blue-900 flex items-center justify-center">
                      <CheckCircle size={13} className="text-white" strokeWidth={3} />
                    </div>
                  )}
                  {status === "active" && (
                    <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center">
                      <Loader2 size={13} className="text-blue-900 animate-spin" strokeWidth={3} />
                    </div>
                  )}
                  {status === "failed" && (
                    <div className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center">
                      <XCircle size={13} className="text-white" strokeWidth={3} />
                    </div>
                  )}
                  {status === "pending" && (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-200 bg-white flex items-center justify-center" />
                  )}
                </div>
                <div className="flex-1">
                  <p className={`text-[13px] font-medium ${
                    status === "completed" ? "text-gray-950" :
                    status === "active" ? "text-blue-900" :
                    status === "failed" ? "text-red-600" : "text-gray-400"
                  }`}>
                    {s.label}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {status === "completed" ? (idx === 2 && simulateFailure ? "Failed" : "Completed") :
                     status === "active" ? "In Progress..." :
                     status === "failed" ? "Failed" : "Pending"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 flex items-start gap-2.5 mb-5">
          <AlertTriangle size={15} className="text-slate-400 mt-0.5 shrink-0" />
          <p className="text-[12px] text-slate-500 leading-normal">
            Please do not close this window. This may take a few minutes.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 pt-4">
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-gray-400">Mode:</span>
            <button
              onClick={() => setSimulateFailure(!simulateFailure)}
              className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                simulateFailure
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-green-50 text-green-700 border-green-200"
              }`}
            >
              {simulateFailure ? "Simulating Failure" : "Simulating Success"}
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px] h-8">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── 2. Indexing Complete Modal ───────────────────────────────────────────────
interface IndexingCompleteModalProps {
  source?: SourceInfo;
  version: string;
  onClose: () => void;
}

export function IndexingCompleteModal({ source, version, onClose }: IndexingCompleteModalProps) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[440px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mb-4">
            <CheckCircle size={28} className="text-blue-900" />
          </div>
          <h2 className="text-[17px] font-bold text-gray-900 mb-1">Indexing Complete!</h2>
          <p className="text-[12px] text-gray-500">{source?.name ?? "PostgreSQL"} · {source?.subtitle ?? "Sales DW"}</p>

          <div className="mt-5 bg-gray-50 border border-gray-100 rounded-xl p-4 w-full text-left space-y-3.5">
            <div className="flex justify-between items-center text-[12px]">
              <span className="text-gray-500 font-medium">VERSION</span>
              <span className="font-mono text-gray-900 font-semibold">{version}</span>
            </div>
            <div className="flex justify-between items-center text-[12px]">
              <span className="text-gray-500 font-medium">DOCUMENTS PROCESSED</span>
              <span className="font-mono text-gray-900 font-semibold">1,204 Chunks</span>
            </div>
            <div className="flex justify-between items-center text-[12px]">
              <span className="text-gray-500 font-medium">VECTOR DB STATUS</span>
              <span className="text-[12px] text-blue-900 font-medium flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Synced to Qdrant successfully
              </span>
            </div>
            <div className="flex justify-between items-center text-[12px]">
              <span className="text-gray-500 font-medium">METHOD</span>
              <span className="text-gray-900 font-medium">Dense & Sparse Retrieval Enabled</span>
            </div>
          </div>
        </div>
        <div className="mt-4 flex justify-center">
          <button
            className="w-full bg-[#1a2744] hover:bg-[#243460] text-white text-[13px] font-medium py-2.5 rounded-lg transition-colors"
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 3. Ingestion Failed Modal ────────────────────────────────────────────────
interface IngestionFailedModalProps {
  source?: SourceInfo;
  errorMsg: string;
  onClose: () => void;
  onRetry: () => void;
}

export function IngestionFailedModal({ source, errorMsg, onClose, onRetry }: IngestionFailedModalProps) {
  const steps = [
    { label: "Normalize and Validate", duration: "Completed in 1.2s", status: "completed" },
    { label: "Chunk Documents", duration: "Completed in 4.5s", status: "completed" },
    { label: "Generate Dense/Sparse Vectors", duration: "Failed at 6.1s", status: "failed" },
    { label: "Index to Qdrant", duration: "Pending", status: "pending" },
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[480px] p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <div className="flex gap-4.5 mb-5">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shrink-0">
            <XCircle size={22} className="text-red-600" />
          </div>
          <div>
            <h2 className="text-[16px] font-bold text-gray-900">Ingestion Failed</h2>
            <p className="text-[12px] text-gray-500">The knowledge pipeline encountered a critical error during execution.</p>
          </div>
        </div>

        <div className="space-y-4 mb-5">
          {steps.map((s, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                {s.status === "completed" && (
                  <div className="w-5 h-5 rounded-full bg-blue-900 flex items-center justify-center">
                    <CheckCircle size={13} className="text-white" strokeWidth={3} />
                  </div>
                )}
                {s.status === "failed" && (
                  <div className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center">
                    <XCircle size={13} className="text-white" strokeWidth={3} />
                  </div>
                )}
                {s.status === "pending" && (
                  <div className="w-5 h-5 rounded-full border-2 border-gray-200 bg-white" />
                )}
              </div>
              <div className="flex-1">
                <p className={`text-[12px] font-medium ${s.status === "failed" ? "text-red-600" : "text-gray-800"}`}>
                  {s.label}
                </p>
                <p className="text-[10px] text-gray-400">{s.duration}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-red-50 border border-red-100 rounded-lg p-3 flex items-start gap-2.5 mb-5">
          <AlertTriangle size={15} className="text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-[12px] text-red-800 font-medium">Error: External LLM Provider rate limit exceeded.</p>
            <p className="text-[11px] text-red-500/80 mt-0.5">Could not generate embeddings. Please check your billing settings or retry.</p>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-gray-100 pt-4">
          <Button variant="outline" size="sm" onClick={onClose} className="text-[12px] h-8">
            Cancel
          </Button>
          <button
            onClick={onRetry}
            className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px] font-medium px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw size={12} /> Retry Failed Step
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 4. Version History Modal ─────────────────────────────────────────────────
interface VersionHistoryModalProps {
  source?: SourceInfo;
  onClose: () => void;
}

export function VersionHistoryModal({ source, onClose }: VersionHistoryModalProps) {
  const runs = [
    { version: "v1.3", date: "Just now", duration: "4m 12s", count: "1,204 chunks", status: "completed" },
    { version: "v1.2", date: "2 hrs ago", duration: "4m 12s", count: "1,080 chunks", status: "completed" },
    { version: "v1.1", date: "1 day ago", duration: "3m 48s", count: "950 chunks", status: "completed" },
    { version: "v1.0", date: "3 days ago", duration: "5m 03s", count: "800 chunks", status: "completed" },
    { version: "v0.9-beta", date: "1 week ago", duration: "6m 27s", count: "0 chunks", status: "failed" },
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[600px] max-h-[80vh] flex flex-col relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>

        <div className="px-6 pt-5 pb-3 border-b border-gray-100 flex items-center gap-2">
          <Clock size={16} className="text-slate-500" />
          <div>
            <h2 className="text-[15px] font-bold text-gray-900">Version History</h2>
            <p className="text-[12px] text-gray-500">{source?.name ?? "PostgreSQL"} · {source?.subtitle ?? "Sales DW"}</p>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-4 flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                <th className="py-2.5">Version</th>
                <th className="py-2.5">Date</th>
                <th className="py-2.5">Duration</th>
                <th className="py-2.5">Assets</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {runs.map((r, i) => (
                <tr key={i} className="text-[12px] text-gray-700 hover:bg-gray-50/50">
                  <td className="py-3 font-mono font-semibold text-gray-900">{r.version}</td>
                  <td className="py-3 text-gray-500">{r.date}</td>
                  <td className="py-3 font-mono">{r.duration}</td>
                  <td className="py-3">{r.count}</td>
                  <td className="py-3 text-right">
                    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium font-mono ${
                      r.status === "completed"
                        ? "bg-green-50 text-green-700 border border-green-100"
                        : "bg-red-50 text-red-700 border border-red-100"
                    }`}>
                      {r.status === "completed" ? "Success" : "Failed"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-gray-100 flex justify-end">
          <Button size="sm" className="bg-[#1a2744] hover:bg-[#243460] text-white text-[12px]" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
