import React, { useEffect, useState } from "react";
import { Loader2, RefreshCcw, Save, FolderEdit } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";

const AdminPanel = ({ adminCode }) => {
  const [datasets, setDatasets] = useState({});
  const [activeDataset, setActiveDataset] = useState("");
  const [isSwitching, setIsSwitching] = useState(false);
  const [kbFiles, setKbFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState("");
  const [fileContent, setFileContent] = useState("");
  const [savingFile, setSavingFile] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    refreshDatasets();
    refreshKbList();
  }, [adminCode]);

  const refreshDatasets = async () => {
    try {
      const resp = await fetch(`${API_URL}/admin/datasets`, {
        headers: adminCode ? { "X-Admin-Code": adminCode } : {},
      });
      const data = await resp.json();
      setDatasets(data.datasets || {});
      setActiveDataset(data.active || "");
    } catch (err) {
      setMessage(`Failed to load datasets: ${err.message}`);
    }
  };

  const refreshKbList = async () => {
    try {
      const resp = await fetch(`${API_URL}/admin/kb`, {
        headers: adminCode ? { "X-Admin-Code": adminCode } : {},
      });
      const data = await resp.json();
      setKbFiles(data.files || []);
    } catch (err) {
      setMessage(`Failed to load knowledge base: ${err.message}`);
    }
  };

  const handleSwitch = async (name) => {
    setIsSwitching(true);
    setMessage("");
    try {
      const resp = await fetch(`${API_URL}/admin/datasets/switch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(adminCode ? { "X-Admin-Code": adminCode } : {}),
        },
        body: JSON.stringify({ name }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Failed to switch dataset.");
      }
      setActiveDataset(data.active);
      setMessage(`Active dataset set to ${data.active}`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setIsSwitching(false);
    }
  };

  const loadFile = async (name) => {
    setLoadingFile(true);
    setMessage("");
    try {
      const resp = await fetch(
        `${API_URL}/admin/kb?file=${encodeURIComponent(name)}`,
        {
          headers: adminCode ? { "X-Admin-Code": adminCode } : {},
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Failed to load file.");
      }
      setSelectedFile(data.name);
      setFileContent(data.content);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoadingFile(false);
    }
  };

  const saveFile = async () => {
    if (!selectedFile.trim()) {
      setMessage("Choose a file or enter a new name.");
      return;
    }
    setSavingFile(true);
    setMessage("");
    try {
      const resp = await fetch(`${API_URL}/admin/kb`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(adminCode ? { "X-Admin-Code": adminCode } : {}),
        },
        body: JSON.stringify({ name: selectedFile, content: fileContent }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Failed to save file.");
      }
      setMessage(`Saved ${data.saved}`);
      setKbFiles(data.files || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSavingFile(false);
    }
  };

  return (
    <div className="bg-slate-950 text-slate-100 min-h-[calc(100vh-4rem)] px-4 pb-12">
      <div className="max-w-6xl mx-auto space-y-8">
        <section className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-[0_25px_80px_rgba(15,23,42,0.35)] p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                Dataset Control
              </p>
              <h2 className="text-2xl font-semibold">
                Active Vector Store: {activeDataset || "none"}
              </h2>
            </div>
            <button
              className="inline-flex items-center gap-2 text-xs border border-white/20 rounded-full px-3 py-1.5"
              onClick={refreshDatasets}
            >
              <RefreshCcw size={14} />
              Refresh
            </button>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {Object.entries(datasets).map(([name, info]) => (
              <button
                key={name}
                onClick={() => handleSwitch(name)}
                disabled={isSwitching}
                className={`text-left rounded-2xl border px-4 py-3 transition ${
                  activeDataset == name
                    ? "border-emerald-400 bg-emerald-500/10"
                    : "border-white/10 hover:border-violet-400"
                }`}
              >
                <p className="font-semibold">{name}</p>
                <p className="text-xs text-slate-300 truncate">
                  ID: {info.vector_store_id}
                </p>
                {info.description && (
                  <p className="text-xs text-slate-400 mt-1">
                    {info.description}
                  </p>
                )}
              </button>
            ))}
            {!Object.keys(datasets).length && (
              <p className="text-sm text-slate-400 col-span-full">
                No datasets registered in datasets.json
              </p>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-[0_25px_80px_rgba(15,23,42,0.35)] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                Knowledge Base Editor
              </p>
              <h2 className="text-2xl font-semibold flex items-center gap-2">
                <FolderEdit size={20} />
                Markdown Files
              </h2>
            </div>
            <button
              className="inline-flex items-center gap-2 text-xs border border-white/20 rounded-full px-3 py-1.5"
              onClick={refreshKbList}
            >
              <RefreshCcw size={14} />
              Refresh
            </button>
          </div>

          <div className="grid gap-8 md:grid-cols-[220px,1fr]">
            <div className="space-y-2 max-h-72 overflow-y-auto pr-2 border border-white/10 rounded-2xl p-3">
              {kbFiles.map((file) => (
                <button
                  key={file.name}
                  className={`w-full text-left rounded-xl px-3 py-2 text-sm transition border ${
                    selectedFile === file.name
                      ? "border-violet-400 bg-violet-500/10"
                      : "border-white/5 hover:border-violet-400"
                  }`}
                  onClick={() => loadFile(file.name)}
                >
                  <p className="font-medium">{file.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {(file.bytes / 1024).toFixed(1)} KB ·{" "}
                    {new Date(file.modified).toLocaleString()}
                  </p>
                </button>
              ))}
              {!kbFiles.length && (
                <p className="text-xs text-slate-400">
                  No markdown files in knowledge_base/
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={selectedFile}
                  onChange={(e) => setSelectedFile(e.target.value)}
                  placeholder="passport_fees.md"
                  className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 focus:outline-none focus:border-violet-400"
                />
                <button
                  onClick={saveFile}
                  disabled={savingFile}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 px-4 py-2 disabled:opacity-40"
                >
                  {savingFile ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <Save size={16} />
                  )}
                  Save
                </button>
              </div>

              <textarea
                rows={12}
                value={fileContent}
                onChange={(e) => setFileContent(e.target.value)}
                placeholder={
                  loadingFile
                    ? "Loading..."
                    : "Select an existing markdown file or create a new one."
                }
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-400"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-[0_25px_80px_rgba(15,23,42,0.35)] p-6">
          <h2 className="text-xl font-semibold mb-2">Vector Ingestion</h2>
          <p className="text-sm text-slate-300">
            Upload DOCX/PDF data into a new OpenAI vector store by running{" "}
            <code className="bg-white/10 px-2 py-1 rounded">
              python ingest_kb.py
            </code>{" "}
            after updating `.env` with OPENAI credentials. Paste the resulting
            `vector_store_id` into `datasets.json`, then use the buttons above to
            switch the active dataset.
          </p>
        </section>

        {message && (
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
