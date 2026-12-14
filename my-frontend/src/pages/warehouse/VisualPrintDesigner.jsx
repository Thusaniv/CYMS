import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { useToast } from "../../hooks/use-toast";
import { printGatePassSlip, getPaperDimensions, parseCustomPaperMm } from "../../lib/printGatePass";
import {
  ArrowLeft,
  Save,
  Eye,
  Grid,
  Magnet,
  Upload,
  Plus,
  Trash2,
  Type,
  Square,
  Minus,
  Table2,
  Image as ImageIcon,
  RotateCcw,
} from "lucide-react";

const TAG_GROUPS = {
  "Business & Company": [
    { tag: "{{company_name}}", label: "Company / Business Name", sample: "ABC Cold Storage (Pvt) Ltd" },
    { tag: "{{company_address}}", label: "Company Address", sample: "No 45, Port Access Rd, Colombo 15" },
    { tag: "{{company_phone}}", label: "Telephone / Mobile", sample: "+94 11 234 5678" },
    { tag: "{{company_email}}", label: "Company Email", sample: "info@abccold.lk" },
    { tag: "{{company_tax}}", label: "Tax / VAT / Reg No", sample: "PV-12345" },
    { tag: "{{company_logo}}", label: "Company Logo", type: "logo" },
  ],
  "Document & Pass": [
    { tag: "{{pass_no}}", label: "Pass / Token No", sample: "GP-202612-0001" },
    { tag: "{{date}}", label: "Document Date", sample: "2026-12-11" },
    { tag: "{{time}}", label: "Document Time", sample: "12:05 PM" },
    { tag: "{{doc_title}}", label: "Document Title", sample: "OUTBOUND GATE PASS" },
    { tag: "{{batch_code}}", label: "Batch Code", sample: "WH-202612-0005" },
    { tag: "{{invoice_ref}}", label: "Store Invoice No", sample: "INV-STORE-1024" },
  ],
  "Customer & Transport": [
    { tag: "{{customer_name}}", label: "Customer Name", sample: "Ocean Fresh Exports" },
    { tag: "{{customer_phone}}", label: "Customer Phone", sample: "077-1234567" },
    { tag: "{{lorry_no}}", label: "Lorry / Vehicle No", sample: "WP-LH-4521" },
    { tag: "{{person_name}}", label: "Driver / Person Name", sample: "Kamal Perera" },
    { tag: "{{person_id_no}}", label: "NIC / ID No", sample: "901234567V" },
  ],
  "Billing & Slab": [
    { tag: "{{days_stored}}", label: "Days Stored", sample: "18 days" },
    { tag: "{{total_charge}}", label: "Net Slab Total / Balance", sample: "Rs. 13,500.00" },
    { tag: "{{gross_charge}}", label: "Gross Slab Charge", sample: "Rs. 14,000.00" },
    { tag: "{{advance_paid}}", label: "Advance Paid", sample: "Rs. 500.00" },
    { tag: "{{expected_out_date}}", label: "Expected Out Date", sample: "2026-12-30" },
    { tag: "{{slab_plan}}", label: "Slab Plan & Rate", sample: "Standard (16-30d)" },
    { tag: "{{payment_method}}", label: "Payment Method (Cash / Card)", sample: "Cash" },
    { tag: "{{payment_status}}", label: "Payment Status (Paid / Pending)", sample: "Paid" },
  ],
};

const getStarterLayout = () => [
  { id: "el-1", type: "field", prefix: "", tag: "{{company_name}}", text: "", x: 30, y: 24, w: 320, h: 32, fontSize: 18, bold: true, align: "left", color: "#0f766e", border: false, hideOnPreprinted: true },
  { id: "el-2", type: "field", prefix: "", tag: "{{company_address}}", text: "", x: 30, y: 58, w: 320, h: 24, fontSize: 11, bold: false, align: "left", color: "#475569", border: false, hideOnPreprinted: true },
  { id: "el-3", type: "box", text: "", x: 460, y: 24, w: 290, h: 74, fontSize: 12, bold: false, align: "left", color: "#0f172a", border: true, hideOnPreprinted: true },
  { id: "el-4", type: "field", prefix: "NO: ", tag: "{{pass_no}}", text: "", x: 472, y: 30, w: 266, h: 22, fontSize: 12, bold: true, align: "left", color: "#0f172a", border: false, hideOnPreprinted: false },
  { id: "el-5", type: "field", prefix: "DATE: ", tag: "{{date}}", text: "", x: 472, y: 52, w: 266, h: 20, fontSize: 11, bold: false, align: "left", color: "#334155", border: false, hideOnPreprinted: false },
  { id: "el-6", type: "field", prefix: "TIME: ", tag: "{{time}}", text: "", x: 472, y: 72, w: 266, h: 20, fontSize: 11, bold: false, align: "left", color: "#334155", border: false, hideOnPreprinted: false },
  { id: "el-7", type: "field", prefix: "CUSTOMER: ", tag: "{{customer_name}}", text: "", x: 30, y: 112, w: 400, h: 26, fontSize: 12, bold: true, align: "left", color: "#0f172a", border: true, hideOnPreprinted: false },
  { id: "el-8", type: "field", prefix: "LORRY / PERSON: ", tag: "{{lorry_no}} - {{person_name}}", text: "", x: 30, y: 142, w: 400, h: 24, fontSize: 11, bold: false, align: "left", color: "#334155", border: true, hideOnPreprinted: false },
  { id: "el-9", type: "field", prefix: "", tag: "{{doc_title}}", text: "", x: 460, y: 112, w: 290, h: 36, fontSize: 13, bold: true, align: "center", color: "#0f766e", border: true, hideOnPreprinted: true },
  { id: "el-10", type: "table", text: "Dynamic Item Table", x: 30, y: 186, w: 720, h: 220, fontSize: 12, bold: false, align: "left", color: "#0f172a", border: true, hideOnPreprinted: false },
  { id: "el-11", type: "field", prefix: "NET TOTAL: ", tag: "{{total_charge}}", text: "", x: 490, y: 420, w: 260, h: 34, fontSize: 14, bold: true, align: "right", color: "#0f172a", border: true, hideOnPreprinted: false },
  { id: "el-12", type: "text", text: "PREPARED BY", x: 50, y: 490, w: 160, h: 28, fontSize: 11, bold: true, align: "center", color: "#475569", border: true, hideOnPreprinted: true },
  { id: "el-13", type: "text", text: "CHECKED BY", x: 310, y: 490, w: 160, h: 28, fontSize: 11, bold: true, align: "center", color: "#475569", border: true, hideOnPreprinted: true },
  { id: "el-14", type: "text", text: "AUTHORISED BY", x: 570, y: 490, w: 160, h: 28, fontSize: 11, bold: true, align: "center", color: "#475569", border: true, hideOnPreprinted: true },
];

export default function VisualPrintDesigner() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedTemplate = searchParams.get("template");
  const { toast } = useToast();

  const [templates, setTemplates] = useState([]);
  const [company, setCompany] = useState({});
  const [selectedKey, setSelectedKey] = useState("gate_pass_out");
  const [tagGroup, setTagGroup] = useState("Business & Company");

  const [elements, setElements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [paperSize, setPaperSize] = useState("A5");
  const [orientation, setOrientation] = useState("landscape");
  const [preprintedMode, setPreprintedMode] = useState(false);
  const [bgImage, setBgImage] = useState("");
  const [snap, setSnap] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [saving, setSaving] = useState(false);

  const dragRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.get("/warehouse/print-templates"),
      api.get("/warehouse/company-settings"),
    ])
      .then(([tplRes, compRes]) => {
        const list = tplRes.data || [];
        setTemplates(list);
        setCompany(compRes.data || {});
        if (list.length > 0) {
          const initial =
            (requestedTemplate && list.find((t) => t.template_key === requestedTemplate)) ||
            list.find((t) => t.template_key === "gate_pass_in") ||
            list[0];
          loadTemplateIntoState(initial);
        }
      })
      .catch(console.error);
  }, []);

  const loadTemplateIntoState = (tpl) => {
    if (!tpl) return;
    setSelectedKey(tpl.template_key);
    setPaperSize(tpl.paper_size || "A5");
    setOrientation(tpl.orientation || "landscape");
    setPreprintedMode(Boolean(tpl.preprinted_mode));
    setBgImage(tpl.bg_image || "");
    setElements(
      Array.isArray(tpl.layout_json) && tpl.layout_json.length > 0
        ? tpl.layout_json
        : getStarterLayout()
    );
    setSelectedId(null);
  };

  const handleSelectTemplate = (key) => {
    const found = templates.find((t) => t.template_key === key);
    if (found) loadTemplateIntoState(found);
  };

  const { w: canvasW, h: canvasH } = getPaperDimensions(paperSize, orientation);
  const customMm = parseCustomPaperMm(paperSize);
  const isCustomPaper = Boolean(customMm) || !["A4", "A5", "80mm"].includes(paperSize);

  const snapVal = (v) => (snap ? Math.round(v / 10) * 10 : Math.round(v));

  // Mouse drag & resize handlers
  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current) return;
      const { id, mode, startX, startY, origX, origY, origW, origH } = dragRef.current;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      setElements((prev) =>
        prev.map((el) => {
          if (el.id !== id) return el;
          if (mode === "move") {
            return {
              ...el,
              x: Math.max(0, Math.min(canvasW - el.w, snapVal(origX + dx))),
              y: Math.max(0, Math.min(canvasH - el.h, snapVal(origY + dy))),
            };
          }
          return {
            ...el,
            w: Math.max(40, Math.min(canvasW - el.x, snapVal(origW + dx))),
            h: Math.max(18, Math.min(canvasH - el.y, snapVal(origH + dy))),
          };
        })
      );
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [canvasW, canvasH, snap]);

  const startDrag = (e, el, mode = "move") => {
    e.stopPropagation();
    setSelectedId(el.id);
    dragRef.current = {
      id: el.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.w,
      origH: el.h,
    };
  };

  const addElement = (partial) => {
    const id = `el-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newEl = {
      id,
      type: "text",
      prefix: "",
      tag: "",
      text: "Text Label",
      x: 40,
      y: 40,
      w: 220,
      h: 28,
      fontSize: 12,
      bold: false,
      align: "left",
      color: "#0f172a",
      border: false,
      hideOnPreprinted: false,
      ...partial,
    };
    setElements((prev) => [...prev, newEl]);
    setSelectedId(id);
  };

  const selectedEl = elements.find((el) => el.id === selectedId);

  const updateSelected = (field, value) => {
    setElements((prev) =>
      prev.map((el) => (el.id === selectedId ? { ...el, [field]: value } : el))
    );
  };

  const deleteSelected = () => {
    setElements((prev) => prev.filter((el) => el.id !== selectedId));
    setSelectedId(null);
  };

  const handleUploadBg = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setBgImage(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    const currentTpl = templates.find((t) => t.template_key === selectedKey);
    if (!currentTpl) return;
    setSaving(true);
    try {
      const payload = {
        ...currentTpl,
        paper_size: paperSize,
        orientation,
        preprinted_mode: preprintedMode,
        bg_image: bgImage,
        layout_json: elements,
      };
      await api.put(`/warehouse/print-templates/${selectedKey}`, payload);
      setTemplates((prev) =>
        prev.map((t) => (t.template_key === selectedKey ? payload : t))
      );
      toast({
        title: "Template Saved",
        description: `${currentTpl.title} saved (${elements.length} elements)`,
      });
    } catch {
      toast({ title: "Error", description: "Failed to save template", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleTestPreview = () => {
    const passType =
      selectedKey === "gate_pass_in"
        ? "in"
        : selectedKey === "path3_receipt"
        ? "out_outside"
        : "out_invoice";

    printGatePassSlip(
      {
        pass_no: "GP-202612-0001",
        pass_type: passType,
        batch_code: "WH-202612-0005",
        item_name: "Frozen Tuna",
        quantity_moved: 50,
        unit: "boxes",
        customer_name: "Ocean Fresh Exports",
        customer_phone: "077-1234567",
        invoice_ref: "INV-STORE-1024",
        lorry_no: "WP-LH-4521",
        person_name: "Kamal Perera",
        person_id_no: "901234567V",
        slab_days: 18,
        slab_amount: 13500,
        gross_charge: 14000,
        advance_paid: 500,
        expected_out_date: "2026-12-30",
        slab_plan: "Standard Cooling Slab (16-30 days)",
        payment_method: "Cash",
        payment_status: "paid",
        status: "active",
      },
      {
        paper_size: paperSize,
        orientation,
        preprinted_mode: preprintedMode,
        layout_json: elements,
      }
    );
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 select-none overflow-hidden">
      {/* Top Studio Toolbar */}
      <header className="h-14 border-b border-slate-800 bg-slate-900 px-4 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-3 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => navigate("/warehouse/settings")}
            className="text-slate-300 hover:text-white hover:bg-slate-800 gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div className="h-5 w-px bg-slate-700" />
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
            VISUAL DESIGNER
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            className="h-8 rounded-md bg-slate-800 border border-slate-700 text-xs px-2.5 text-white"
            value={selectedKey}
            onChange={(e) => handleSelectTemplate(e.target.value)}
          >
            {templates
              .filter((t) => t.template_key !== "warehouse_report")
              .map((t) => (
                <option key={t.template_key} value={t.template_key}>
                  {t.title}
                </option>
              ))}
          </select>

          <select
            className="h-8 rounded-md bg-slate-800 border border-slate-700 text-xs px-2.5 text-white"
            value={isCustomPaper ? "Custom" : paperSize}
            onChange={(e) => {
              const val = e.target.value;
              setPaperSize(val === "Custom" ? "210x148mm" : val);
            }}
          >
            <option value="A4">A4 Full Sheet</option>
            <option value="A5">A5 (Half Sheet)</option>
            <option value="80mm">80mm Thermal</option>
            <option value="Custom">Custom (mm)</option>
          </select>

          {isCustomPaper && (
            <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-md px-2 h-8 text-xs">
              <input
                type="number"
                min={40}
                max={1000}
                className="w-12 bg-transparent text-white text-center outline-none"
                value={customMm?.wMm || 210}
                onChange={(e) => {
                  const wMm = Math.max(40, Math.min(1000, Number(e.target.value) || 40));
                  setPaperSize(`${wMm}x${customMm?.hMm || 148}mm`);
                }}
                title="Custom Width (mm)"
              />
              <span className="text-slate-400">×</span>
              <input
                type="number"
                min={40}
                max={1000}
                className="w-12 bg-transparent text-white text-center outline-none"
                value={customMm?.hMm || 148}
                onChange={(e) => {
                  const hMm = Math.max(40, Math.min(1000, Number(e.target.value) || 40));
                  setPaperSize(`${customMm?.wMm || 210}x${hMm}mm`);
                }}
                title="Custom Height (mm)"
              />
              <span className="text-slate-400">mm</span>
            </div>
          )}

          {paperSize !== "80mm" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOrientation((o) => (o === "portrait" ? "landscape" : "portrait"))}
              className="h-8 text-xs bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
            >
              {orientation === "landscape" ? "Landscape" : "Portrait"}
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => setPreprintedMode((v) => !v)}
            className={`h-8 text-xs border-slate-700 ${
              preprintedMode ? "bg-amber-600 text-white border-amber-500" : "bg-slate-800 text-slate-300"
            }`}
          >
            Pre-printed Paper
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setSnap((v) => !v)}
            className={`h-8 text-xs gap-1 border-slate-700 ${
              snap ? "bg-indigo-600 text-white border-indigo-500" : "bg-slate-800 text-slate-300"
            }`}
          >
            <Magnet className="w-3.5 h-3.5" /> Snap
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowGrid((v) => !v)}
            className={`h-8 text-xs gap-1 border-slate-700 ${
              showGrid ? "bg-indigo-600 text-white border-indigo-500" : "bg-slate-800 text-slate-300"
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> Grid
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleTestPreview}
            className="h-8 text-xs gap-1.5 bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
          >
            <Eye className="w-3.5 h-3.5" /> Live Test Preview
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Template"}
          </Button>
        </div>
      </header>

      {/* Main 3-Pane Studio */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT PALETTE */}
        <aside className="w-64 border-r border-slate-800 bg-slate-900/90 p-3.5 overflow-y-auto space-y-5 shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Static Components
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => addElement({ type: "text", text: "Text Label", w: 180, h: 26 })}
                className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs"
              >
                <Type className="w-3.5 h-3.5 text-cyan-400" /> Text Label
              </button>
              <button
                onClick={() => addElement({ type: "box", text: "", w: 220, h: 70, border: true, hideOnPreprinted: true })}
                className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs"
              >
                <Square className="w-3.5 h-3.5 text-emerald-400" /> Box / Border
              </button>
              <button
                onClick={() => addElement({ type: "line", text: "", w: 300, h: 4, hideOnPreprinted: true })}
                className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs"
              >
                <Minus className="w-3.5 h-3.5 text-amber-400" /> Divider Line
              </button>
              <button
                onClick={() => addElement({ type: "table", text: "Dynamic Item Table", w: 460, h: 160, border: true })}
                className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs"
              >
                <Table2 className="w-3.5 h-3.5 text-pink-400" /> Item Table
              </button>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Pre-Printed Paper Guide
            </div>
            <div className="flex gap-2">
              <label className="flex-1 flex items-center justify-center gap-1.5 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-cyan-400" /> Upload Scanned Paper
                <input type="file" accept="image/*" onChange={handleUploadBg} className="hidden" />
              </label>
              {bgImage && (
                <Button size="icon" variant="ghost" onClick={() => setBgImage("")} className="text-rose-400 h-8 w-8">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Data Tags
            </div>
            <select
              className="w-full h-8 rounded-md bg-slate-800 border border-slate-700 text-xs px-2 mb-2.5 text-white"
              value={tagGroup}
              onChange={(e) => setTagGroup(e.target.value)}
            >
              {Object.keys(TAG_GROUPS).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <div className="space-y-1.5">
              {(TAG_GROUPS[tagGroup] || []).map((t) => (
                <button
                  key={t.tag}
                  onClick={() =>
                    t.type === "logo"
                      ? addElement({ type: "logo", tag: t.tag, w: 90, h: 60, hideOnPreprinted: true })
                      : addElement({ type: "field", tag: t.tag, prefix: "", w: 220, h: 26 })
                  }
                  className="w-full flex items-center justify-between p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-left transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-100 truncate">{t.label}</div>
                    {t.sample && <div className="text-[10px] text-slate-400 truncate">Ex: {t.sample}</div>}
                  </div>
                  <Plus className="w-3.5 h-3.5 text-cyan-400 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setElements(getStarterLayout())}
            className="w-full gap-1.5 text-xs text-slate-400 hover:text-white border border-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Starter Layout
          </Button>
        </aside>

        {/* CENTER PAPER CANVAS */}
        <main
          className="flex-1 bg-slate-950 overflow-auto p-8 flex items-start justify-center"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="relative bg-white text-slate-900 shadow-2xl shrink-0"
            style={{
              width: `${canvasW}px`,
              height: `${canvasH}px`,
              backgroundImage: bgImage
                ? `url(${bgImage})`
                : showGrid
                ? "linear-gradient(to right, #f1f5f9 1px, transparent 1px), linear-gradient(to bottom, #f1f5f9 1px, transparent 1px)"
                : "none",
              backgroundSize: bgImage ? "100% 100%" : "20px 20px",
            }}
          >
            {elements.map((el) => {
              const isSelected = el.id === selectedId;
              const dimmed = preprintedMode && el.hideOnPreprinted;

              return (
                <div
                  key={el.id}
                  onMouseDown={(e) => startDrag(e, el, "move")}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(el.id);
                  }}
                  className={`absolute cursor-move transition-shadow ${
                    isSelected
                      ? "ring-2 ring-cyan-500 bg-cyan-50/20 z-20"
                      : "hover:ring-1 hover:ring-slate-400 z-10"
                  } ${dimmed ? "opacity-25" : ""}`}
                  style={{
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: `${el.w}px`,
                    height: `${el.h}px`,
                    fontSize: `${el.fontSize || 12}px`,
                    fontWeight: el.bold ? 700 : 400,
                    textAlign: el.align || "left",
                    color: el.color || "#0f172a",
                    border:
                      el.type === "line"
                        ? "none"
                        : el.border
                        ? `1px solid ${el.color || "#0f766e"}`
                        : "1px dashed #cbd5e1",
                    backgroundColor: el.type === "line" ? el.color || "#0f172a" : "transparent",
                    padding: el.type === "line" ? 0 : "2px 6px",
                    overflow: "hidden",
                  }}
                >
                  {el.type === "logo" ? (
                    company.logo_data ? (
                      <img src={company.logo_data} alt="Logo" className="w-full h-full object-contain pointer-events-none" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 gap-1">
                        <ImageIcon className="w-3.5 h-3.5" /> Logo
                      </div>
                    )
                  ) : el.type === "table" ? (
                    <div className="w-full h-full flex flex-col text-[10px]">
                      <div className="flex justify-between font-bold bg-slate-100 px-2 py-1 border-b border-slate-300">
                        <span>#</span>
                        <span>ITEM / BATCH</span>
                        <span>QTY</span>
                        <span>UNIT</span>
                        <span>AMOUNT</span>
                      </div>
                      <div className="flex-1 flex items-center justify-center text-slate-400 italic">
                        [Dynamic Item &amp; Cooling Details Area]
                      </div>
                    </div>
                  ) : el.type === "box" ? null : el.type === "line" ? null : (
                    <span className="pointer-events-none">
                      {el.prefix || ""}
                      {el.tag || el.text}
                    </span>
                  )}

                  {isSelected && (
                    <div
                      onMouseDown={(e) => startDrag(e, el, "resize")}
                      className="absolute right-0 bottom-0 w-3 h-3 bg-cyan-500 cursor-se-resize"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </main>

        {/* RIGHT PROPERTY INSPECTOR */}
        <aside className="w-64 border-l border-slate-800 bg-slate-900/90 p-4 overflow-y-auto shrink-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Property Inspector
          </div>

          {!selectedEl ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              Click any element on the paper sheet to adjust its position, size, font, color, or pre-printed visibility.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              {selectedEl.type === "field" && (
                <div>
                  <Label className="text-[11px] text-slate-400">Label Prefix</Label>
                  <Input
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.prefix || ""}
                    onChange={(e) => updateSelected("prefix", e.target.value)}
                    placeholder="e.g. NO: "
                  />
                </div>
              )}

              {selectedEl.type === "text" && (
                <div>
                  <Label className="text-[11px] text-slate-400">Text Content</Label>
                  <Input
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.text || ""}
                    onChange={(e) => updateSelected("text", e.target.value)}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px] text-slate-400">X (px)</Label>
                  <Input
                    type="number"
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.x}
                    onChange={(e) => updateSelected("x", Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-[11px] text-slate-400">Y (px)</Label>
                  <Input
                    type="number"
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.y}
                    onChange={(e) => updateSelected("y", Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-[11px] text-slate-400">Width</Label>
                  <Input
                    type="number"
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.w}
                    onChange={(e) => updateSelected("w", Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-[11px] text-slate-400">Height</Label>
                  <Input
                    type="number"
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.h}
                    onChange={(e) => updateSelected("h", Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px] text-slate-400">Font Size</Label>
                  <Input
                    type="number"
                    className="h-8 mt-1 bg-slate-800 border-slate-700 text-white text-xs"
                    value={selectedEl.fontSize || 12}
                    onChange={(e) => updateSelected("fontSize", Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-[11px] text-slate-400">Color</Label>
                  <Input
                    type="color"
                    className="h-8 mt-1 p-0.5 bg-slate-800 border-slate-700 cursor-pointer"
                    value={selectedEl.color || "#0f172a"}
                    onChange={(e) => updateSelected("color", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label className="text-[11px] text-slate-400">Align</Label>
                <select
                  className="w-full h-8 mt-1 rounded-md bg-slate-800 border border-slate-700 text-xs px-2 text-white"
                  value={selectedEl.align || "left"}
                  onChange={(e) => updateSelected("align", e.target.value)}
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Bold Text</span>
                  <Switch checked={Boolean(selectedEl.bold)} onCheckedChange={(v) => updateSelected("bold", v)} />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Show Border</span>
                  <Switch checked={Boolean(selectedEl.border)} onCheckedChange={(v) => updateSelected("border", v)} />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Hide on Pre-Printed</span>
                  <Switch
                    checked={Boolean(selectedEl.hideOnPreprinted)}
                    onCheckedChange={(v) => updateSelected("hideOnPreprinted", v)}
                  />
                </label>
              </div>

              <Button
                size="sm"
                variant="destructive"
                onClick={deleteSelected}
                className="w-full gap-1.5 mt-3"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Element
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
