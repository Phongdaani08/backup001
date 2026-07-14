"use client";

import { useState, useEffect } from "react";
import { Search, UploadCloud, FileText, Trash2, Eye, Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface DocMeta {
  id: string;
  name: string;
  version: string;
  type: "PDF" | "Markdown" | "Text";
  size: string;
  status: "success" | "syncing" | "failed";
  step: "parse" | "chunk" | "embed" | "index" | "chunk-failed";
}

const INITIAL_DOCS: DocMeta[] = [
  { id: "1", name: "Q3_Sales_Forecast_Methodology.pdf", version: "v1", type: "PDF", size: "2.4 MB", status: "success", step: "index" },
  { id: "2", name: "Data_Dictionary_FINAL.md", version: "v2", type: "Markdown", size: "158 KB", status: "syncing", step: "embed" },
  { id: "3", name: "Meeting_Notes_Architecture_Review.txt", version: "v1", type: "Text", size: "42 KB", status: "success", step: "index" },
  { id: "4", name: "Legacy_ETL_Mapping_Rules.pdf", version: "v1", type: "PDF", size: "5.1 MB", status: "failed", step: "chunk-failed" },
];

export function ApprovedDocsTab() {
  const [docs, setDocs] = useState<DocMeta[]>(INITIAL_DOCS);
  const [search, setSearch] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Filter docs
  const filtered = docs.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase())
  );

  // Ingestion status renderer
  const renderStatus = (doc: DocMeta) => {
    const parseDone = true;
    const chunkDone = doc.step !== "parse" && doc.step !== "chunk-failed";
    const embedDone = chunkDone && doc.step !== "chunk" && doc.step !== "embed";
    const indexDone = doc.step === "index";

    return (
      <div className="flex items-center gap-1.5 text-[11px] font-medium select-none">
        {/* Parse */}
        <span className="text-green-600 flex items-center gap-0.5">
          <CheckCircle size={10} strokeWidth={3} /> Parse
        </span>
        <span className="text-gray-300">➔</span>

        {/* Chunk */}
        {doc.step === "chunk-failed" ? (
          <span className="bg-red-50 text-red-700 border border-red-100 rounded px-1 flex items-center gap-0.5">
            <XCircle size={10} strokeWidth={3} /> Chunk Failed
          </span>
        ) : chunkDone ? (
          <span className="text-green-600 flex items-center gap-0.5">
            <CheckCircle size={10} strokeWidth={3} /> Chunk
          </span>
        ) : doc.step === "chunk" ? (
          <span className="text-blue-600 flex items-center gap-1">
            <Loader2 size={10} className="animate-spin" /> Chunking...
          </span>
        ) : (
          <span className="text-gray-400">Chunk</span>
        )}
        <span className="text-gray-300">➔</span>

        {/* Embed */}
        {doc.step === "chunk-failed" ? (
          <span className="text-gray-300">Embed</span>
        ) : embedDone ? (
          <span className="text-green-600 flex items-center gap-0.5">
            <CheckCircle size={10} strokeWidth={3} /> Embed
          </span>
        ) : doc.step === "embed" ? (
          <span className="text-blue-600 flex items-center gap-1">
            <Loader2 size={10} className="animate-spin" /> Embedding...
          </span>
        ) : (
          <span className="text-gray-400">Embed</span>
        )}
        <span className="text-gray-300">➔</span>

        {/* Index */}
        {doc.step === "chunk-failed" ? (
          <span className="text-gray-300">Index</span>
        ) : indexDone ? (
          <span className="text-green-600 flex items-center gap-0.5">
            <CheckCircle size={10} strokeWidth={3} /> Index
          </span>
        ) : doc.step === "index" && doc.status === "syncing" ? (
          <span className="text-blue-600 flex items-center gap-1">
            <Loader2 size={10} className="animate-spin" /> Indexing...
          </span>
        ) : (
          <span className="text-gray-400">Index</span>
        )}
      </div>
    );
  };

  const handleSimulatedUpload = () => {
    setIsUploading(true);
    setUploadProgress(0);
  };

  // Upload simulation timer
  useEffect(() => {
    if (!isUploading) return;

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            const newDoc: DocMeta = {
              id: String(Date.now()),
              name: `Uploaded_Schema_Rules_${Math.floor(Math.random() * 100)}.txt`,
              version: "v1",
              type: "Text",
              size: "84 KB",
              status: "syncing",
              step: "chunk",
            };
            setDocs((prevDocs) => [newDoc, ...prevDocs]);
            setIsUploading(false);
          }, 300);
          return 100;
        }
        return prev + 10;
      });
    }, 150);

    return () => clearInterval(interval);
  }, [isUploading]);

  // Document pipeline status simulation timer
  useEffect(() => {
    const timer = setInterval(() => {
      setDocs((prevDocs) =>
        prevDocs.map((doc) => {
          if (doc.status === "syncing") {
            if (doc.step === "chunk") {
              return { ...doc, step: "embed" };
            }
            if (doc.step === "embed") {
              return { ...doc, step: "index", status: "success" };
            }
          }
          return doc;
        })
      );
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const handleDelete = (id: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <div>
      {/* Upload Box */}
      <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 mb-6 bg-white flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mb-3">
          <UploadCloud size={24} className="text-blue-900" />
        </div>
        <h3 className="text-[14px] font-semibold text-gray-900 mb-1">Upload Source Documents</h3>
        <p className="text-[12px] text-gray-400 mb-4 max-w-sm">
          Drag and drop files here or click to browse. Supported formats: PDF, TXT, MD.
        </p>

        {isUploading ? (
          <div className="w-[300px]">
            <div className="flex justify-between text-[11px] text-gray-500 mb-1">
              <span>Uploading files...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-900 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <Button
            size="sm"
            className="border-gray-300 text-gray-700 bg-white hover:bg-slate-50 border flex items-center gap-1.5 h-9 px-4 font-medium"
            onClick={handleSimulatedUpload}
          >
            <UploadCloud size={13} /> Select Files &amp; Set Metadata
          </Button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <div className="relative w-[280px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9 text-[12px] border-gray-300 focus-visible:ring-0"
          />
        </div>
      </div>

      {/* Table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
        <ScrollArea className="w-full">
          <div className="min-w-[900px]">
            {/* Header */}
            <div className="grid grid-cols-[1.5fr_120px_120px_1fr_140px] bg-gray-50 border-b border-gray-200">
              {["Document Name", "Type", "Size", "Pipeline Status", "Actions"].map((h, i) => (
                <div key={h} className={`px-4 py-2.5 ${i === 4 ? "flex justify-end" : ""}`}>
                  <span className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">{h}</span>
                </div>
              ))}
            </div>

            {/* Rows */}
            {filtered.map((doc, idx) => (
              <div
                key={doc.id}
                className={`grid grid-cols-[1.5fr_120px_120px_1fr_140px] items-center ${
                  idx > 0 ? "border-t border-gray-100" : ""
                }`}
              >
                {/* Doc Name */}
                <div className="px-4 py-3 flex items-center gap-2">
                  <FileText size={16} className="text-red-500 shrink-0" />
                  <span className="text-[13px] font-semibold text-gray-900 truncate max-w-[280px]">{doc.name}</span>
                  <span className="bg-gray-100 text-gray-500 text-[10px] font-mono rounded px-1.5 py-0.5 shrink-0">
                    {doc.version}
                  </span>
                </div>

                {/* Type */}
                <div className="px-4 py-3 text-[12px] text-gray-600">
                  {doc.type}
                </div>

                {/* Size */}
                <div className="px-4 py-3 text-[12px] text-gray-600 font-mono">
                  {doc.size}
                </div>

                {/* Ingestion Pipeline Status */}
                <div className="px-4 py-3">
                  {renderStatus(doc)}
                </div>

                {/* Actions */}
                <div className="flex justify-end px-4 py-3 gap-2">
                  <button className="text-gray-400 hover:text-gray-700 p-1 cursor-pointer">
                    <Eye size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="px-4 py-12 text-center text-gray-400 text-[13px]">No documents uploaded.</div>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between mt-4 text-[12px] text-gray-500 px-2">
        <span>Showing 1 to {filtered.length} of {filtered.length} entries</span>
        <div className="flex gap-1.5">
          <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled>
            &lt;
          </Button>
          <Button variant="outline" size="sm" className="h-8 w-8 p-0 bg-blue-50/50 text-blue-900 border-blue-200">
            1
          </Button>
          <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled>
            &gt;
          </Button>
        </div>
      </div>
    </div>
  );
}
