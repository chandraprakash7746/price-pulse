import { useState } from "react";
import { Upload, X, FileSpreadsheet, CheckCircle2 } from "lucide-react";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Import Store Data</h3>
              <p className="text-xs text-slate-500">Supports Microsoft Excel (.xlsx) & CSV formats</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm">
          {[
            { label: "1. Product Catalogue", hint: "Cost, selling price, pack size & min margin", file: catFile, setter: setCatFile },
            { label: "2. Sales History", hint: "3-month monthly units sold & revenue", file: salesFile, setter: setSalesFile },
            { label: "3. Competitor Listings", hint: "Competitor pack sizes, prices & source dates", file: compFile, setter: setCompFile },
          ].map((item, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-800">{item.label}</label>
                {item.file && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {item.file.name}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mb-2">{item.hint}</p>
              <input
                type="file"
                accept=".csv, .xlsx, .xls"
                onChange={(e) => item.setter(e.target.files[0])}
                className="w-full rounded-lg border border-slate-300 bg-white p-1.5 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>
          ))}

          <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Running Pricing Engine..." : "Import & Analyze"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}