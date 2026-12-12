import { useState } from "react";
import { Upload, X, FileSpreadsheet } from "lucide-react";

export default function CsvUploadModal({ isOpen, onClose, onSuccess }) {
  const [catFile, setCatFile] = useState(null);
  const [salesFile, setSalesFile] = useState(null);
  const [compFile, setCompFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!catFile || !salesFile || !compFile) {
      alert("Please select all 3 Excel (.xlsx) or CSV files.");
      return;
    }

    const formData = new FormData();
    formData.append("catalogue", catFile);
    formData.append("sales", salesFile);
    formData.append("competitors", compFile);

    setUploading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/upload-csv", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      await onSuccess();
      onClose();
    } catch (err) {
      alert("Error uploading files. Please check column headers in your Excel/CSV sheets.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Upload Store Excel / CSV Files</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-sm">
          <div>
            <label className="block font-medium text-slate-700 mb-1">1. Product Catalogue (.xlsx / .csv)</label>
            <input
              type="file"
              accept=".csv, .xlsx, .xls"
              onChange={(e) => setCatFile(e.target.files[0])}
              className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">2. Sales History (.xlsx / .csv)</label>
            <input
              type="file"
              accept=".csv, .xlsx, .xls"
              onChange={(e) => setSalesFile(e.target.files[0])}
              className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">3. Competitor Listings (.xlsx / .csv)</label>
            <input
              type="file"
              accept=".csv, .xlsx, .xls"
              onChange={(e) => setCompFile(e.target.files[0])}
              className="w-full rounded-lg border border-slate-300 p-1.5 text-xs"
            />
          </div>

          <div className="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Analyzing..." : "Upload & Analyze"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}