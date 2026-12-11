import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { useToast } from "../../hooks/use-toast";
import {
  Settings2,
  Save,
  Building2,
  FileText,
  Hash,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  Upload,
  Trash2,
  Eye,
} from "lucide-react";

const PLACEHOLDERS = [
  { key: "{{company_name}}", label: "Company Name" },
  { key: "{{pass_no}}", label: "Pass / Token No" },
  { key: "{{date}}", label: "Date & Time" },
  { key: "{{batch_code}}", label: "Batch Code" },
  { key: "{{item_name}}", label: "Item Name" },
  { key: "{{quantity}}", label: "Quantity" },
  { key: "{{customer_name}}", label: "Customer" },
  { key: "{{customer_phone}}", label: "Customer Phone" },
  { key: "{{invoice_ref}}", label: "Invoice Ref" },
  { key: "{{lorry_no}}", label: "Lorry No" },
  { key: "{{person_name}}", label: "Driver / Person" },
  { key: "{{person_id_no}}", label: "NIC / ID No" },
  { key: "{{days_stored}}", label: "Days Stored" },
  { key: "{{total_charge}}", label: "Total Charge" },
];

const SAMPLE_DATA = {
  "{{company_name}}": "ABC Cold Storage (Pvt) Ltd",
  "{{pass_no}}": "GP-202612-0001",
  "{{date}}": new Date().toLocaleString(),
  "{{batch_code}}": "WH-202612-0005",
  "{{item_name}}": "Frozen Tuna",
  "{{quantity}}": "50 boxes",
  "{{customer_name}}": "Ocean Fresh Exports",
  "{{customer_phone}}": "077-1234567",
  "{{invoice_ref}}": "INV-STORE-1024",
  "{{lorry_no}}": "WP-LH-4521",
  "{{person_name}}": "Kamal Perera",
  "{{person_id_no}}": "901234567V",
  "{{days_stored}}": "18",
  "{{total_charge}}": "13,500.00",
};

const getNumberPreview = (s) => {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const period =
    s.include_period && s.reset_type === "monthly"
      ? `${y}${m}`
      : s.include_period && s.reset_type === "yearly"
      ? y
      : "";
  const padded = String(Number(s.next_number || 1)).padStart(Number(s.digits || 4), "0");
  const mid = period ? `${period}-${padded}` : padded;
  return `${s.prefix || ""}${mid}${s.suffix || ""}`;
};

const renderPreviewHtml = (html, company) => {
  let out = html || "";
  const map = {
    ...SAMPLE_DATA,
    "{{company_name}}": company?.company_name || SAMPLE_DATA["{{company_name}}"],
  };
  Object.entries(map).forEach(([k, v]) => {
    out = out.split(k).join(v);
  });
  return out;
};

export default function WarehouseSettings() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("company");

  // Company details
  const [company, setCompany] = useState({
    company_name: "",
    tagline: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    tax_reg_no: "",
    logo_data: "",
  });
  const [savingCompany, setSavingCompany] = useState(false);

  // Print templates
  const [templates, setTemplates] = useState([]);
  const [selectedKey, setSelectedKey] = useState("gate_pass_in");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const editorRef = useRef(null);

  // Number series
  const [seriesList, setSeriesList] = useState([]);
  const [savingKey, setSavingKey] = useState(null);

  const loadAll = async () => {
    try {
      const [compRes, tplRes, nsRes] = await Promise.all([
        api.get("/warehouse/company-settings"),
        api.get("/warehouse/print-templates"),
        api.get("/warehouse/number-series"),
      ]);
      setCompany(compRes.data || {});
      setTemplates(tplRes.data || []);
      setSeriesList(nsRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentTemplate = templates.find((t) => t.template_key === selectedKey);

  // Sync contentEditable when switching templates
  useEffect(() => {
    if (editorRef.current && currentTemplate) {
      editorRef.current.innerHTML = currentTemplate.body_html || "";
    }
  }, [selectedKey, templates.length]);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCompany((prev) => ({ ...prev, logo_data: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      const res = await api.put("/warehouse/company-settings", company);
      setCompany(res.data);
      toast({ title: "Saved", description: "Company details updated" });
    } catch {
      toast({ title: "Error", description: "Failed to save company details", variant: "destructive" });
    } finally {
      setSavingCompany(false);
    }
  };

  const updateTemplateField = (field, value) => {
    setTemplates((prev) =>
      prev.map((t) => (t.template_key === selectedKey ? { ...t, [field]: value } : t))
    );
  };

  const execFormat = (cmd) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, null);
    if (editorRef.current) {
      updateTemplateField("body_html", editorRef.current.innerHTML);
    }
  };

  const insertPlaceholder = (token) => {
    editorRef.current?.focus();
    document.execCommand("insertText", false, token);
    if (editorRef.current) {
      updateTemplateField("body_html", editorRef.current.innerHTML);
    }
  };

  const handleSaveTemplate = async () => {
    if (!currentTemplate) return;
    setSavingTemplate(true);
    try {
      const payload = {
        ...currentTemplate,
        body_html: editorRef.current ? editorRef.current.innerHTML : currentTemplate.body_html,
      };
      await api.put(`/warehouse/print-templates/${currentTemplate.template_key}`, payload);
      toast({ title: "Saved", description: `${currentTemplate.title} print format saved` });
      loadAll();
    } catch {
      toast({ title: "Error", description: "Failed to save print template", variant: "destructive" });
    } finally {
      setSavingTemplate(false);
    }
  };

  const updateSeriesField = (key, field, value) => {
    setSeriesList((prev) =>
      prev.map((item) => (item.series_key === key ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveSeries = async (item) => {
    setSavingKey(item.series_key);
    try {
      await api.put(`/warehouse/number-series/${item.series_key}`, item);
      toast({
        title: "Saved",
        description: `${item.label} updated`,
      });
      loadAll();
    } catch {
      toast({ title: "Error", description: "Failed to save number series", variant: "destructive" });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <WarehouseLayout>
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-300">
              <Settings2 className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Warehouse Settings &amp; Print Designer</h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Manage Company Details, No-Code Print Formats (like Word), and Number Series.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "company", label: "Company Details", icon: Building2 },
              { id: "print", label: "Print Format (Word)", icon: FileText },
              { id: "series", label: "Number Series", icon: Hash },
            ].map((t) => (
              <Button
                key={t.id}
                size="sm"
                onClick={() => setActiveTab(t.id)}
                className={`gap-1.5 h-8 text-xs ${
                  activeTab === t.id
                    ? "bg-cyan-500 hover:bg-cyan-400 text-white"
                    : "bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15"
                }`}
              >
                <t.icon className="w-3.5 h-3.5" />
                {t.label}
              </Button>
            ))}
          </div>
        </div>

        {/* TAB 1: COMPANY DETAILS */}
        {activeTab === "company" && (
          <form onSubmit={handleSaveCompany} className="bg-card border rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-base font-bold">Company Details Control</h2>
                <p className="text-xs text-muted-foreground">
                  These details and logo appear automatically on all Gate Passes, Tokens, Receipts, and Reports.
                </p>
              </div>
              <Button type="submit" disabled={savingCompany} className="gap-2">
                <Save className="w-4 h-4" />
                {savingCompany ? "Saving..." : "Save Company Details"}
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold">Company / Warehouse Name *</Label>
                  <Input
                    required
                    className="mt-1"
                    value={company.company_name || ""}
                    onChange={(e) => setCompany({ ...company, company_name: e.target.value })}
                    placeholder="e.g. ABC Cold Storage (Pvt) Ltd"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Tagline / Subtitle</Label>
                  <Input
                    className="mt-1"
                    value={company.tagline || ""}
                    onChange={(e) => setCompany({ ...company, tagline: e.target.value })}
                    placeholder="e.g. Cold Storage & Logistics"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Phone / Hotline</Label>
                  <Input
                    className="mt-1"
                    value={company.phone || ""}
                    onChange={(e) => setCompany({ ...company, phone: e.target.value })}
                    placeholder="e.g. +94 11 234 5678"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Email</Label>
                  <Input
                    className="mt-1"
                    value={company.email || ""}
                    onChange={(e) => setCompany({ ...company, email: e.target.value })}
                    placeholder="e.g. info@company.lk"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Website</Label>
                  <Input
                    className="mt-1"
                    value={company.website || ""}
                    onChange={(e) => setCompany({ ...company, website: e.target.value })}
                    placeholder="e.g. www.company.lk"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Tax / Business Reg No</Label>
                  <Input
                    className="mt-1"
                    value={company.tax_reg_no || ""}
                    onChange={(e) => setCompany({ ...company, tax_reg_no: e.target.value })}
                    placeholder="e.g. PV-12345"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs font-semibold">Full Address</Label>
                  <Input
                    className="mt-1"
                    value={company.address || ""}
                    onChange={(e) => setCompany({ ...company, address: e.target.value })}
                    placeholder="e.g. No 45, Port Access Road, Colombo 15"
                  />
                </div>
              </div>

              {/* Company Logo Upload */}
              <div className="lg:col-span-4 border rounded-xl p-4 bg-muted/20 space-y-3 text-center">
                <Label className="text-xs font-semibold block">Company Logo</Label>
                <div className="h-32 rounded-lg border border-dashed bg-white flex items-center justify-center overflow-hidden p-2">
                  {company.logo_data ? (
                    <img src={company.logo_data} alt="Company Logo" className="max-h-28 object-contain" />
                  ) : (
                    <span className="text-xs text-muted-foreground">No logo uploaded</span>
                  )}
                </div>
                <div className="flex justify-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border bg-white hover:bg-slate-50 text-xs font-medium cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload Logo
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {company.logo_data && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setCompany({ ...company, logo_data: "" })}
                      className="text-rose-500 h-8 text-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB 2: NO-CODE WORD-LIKE PRINT EDITOR */}
        {activeTab === "print" && currentTemplate && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Editor */}
            <div className="lg:col-span-7 bg-card border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Select Print Document</Label>
                  <select
                    className="block mt-1 h-9 rounded-md border border-input bg-background px-3 text-sm font-semibold"
                    value={selectedKey}
                    onChange={(e) => setSelectedKey(e.target.value)}
                  >
                    {templates.map((t) => (
                      <option key={t.template_key} value={t.template_key}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate("/warehouse/print-designer")}
                    className="gap-1.5 border-teal-500 text-teal-700 hover:bg-teal-50"
                  >
                    Open Visual Drag-and-Drop Designer
                  </Button>
                  <Button onClick={handleSaveTemplate} disabled={savingTemplate} className="gap-1.5">
                    <Save className="w-4 h-4" />
                    {savingTemplate ? "Saving..." : "Save Print Format"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Document Heading</Label>
                  <Input
                    className="h-9 mt-1"
                    value={currentTemplate.header_title}
                    onChange={(e) => updateTemplateField("header_title", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Sub-Heading</Label>
                  <Input
                    className="h-9 mt-1"
                    value={currentTemplate.sub_header || ""}
                    onChange={(e) => updateTemplateField("sub_header", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <Label className="text-xs">Paper Size</Label>
                  <select
                    className="w-full h-9 mt-1 rounded-md border border-input bg-background px-2 text-xs"
                    value={currentTemplate.paper_size}
                    onChange={(e) => updateTemplateField("paper_size", e.target.value)}
                  >
                    <option value="A4">A4 Full</option>
                    <option value="A5">A5 Half</option>
                    <option value="80mm">80mm Thermal</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Font Size (px)</Label>
                  <Input
                    type="number"
                    min={10}
                    max={18}
                    className="h-9 mt-1"
                    value={currentTemplate.font_size}
                    onChange={(e) => updateTemplateField("font_size", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Accent Color</Label>
                  <Input
                    type="color"
                    className="h-9 mt-1 p-1 cursor-pointer"
                    value={currentTemplate.accent_color}
                    onChange={(e) => updateTemplateField("accent_color", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5 pb-1">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <Switch
                      checked={Boolean(currentTemplate.show_logo)}
                      onCheckedChange={(v) => updateTemplateField("show_logo", v)}
                    />
                    Show Logo
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <Switch
                      checked={Boolean(currentTemplate.show_signatures)}
                      onCheckedChange={(v) => updateTemplateField("show_signatures", v)}
                    />
                    Signatures
                  </label>
                </div>
              </div>

              {/* Word-style Toolbar */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold">Body Layout (Word-Style Editor)</Label>
                <div className="flex flex-wrap items-center gap-1 p-1.5 bg-muted/50 border rounded-t-lg">
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("bold")} title="Bold">
                    <Bold className="w-3.5 h-3.5" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("italic")} title="Italic">
                    <Italic className="w-3.5 h-3.5" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("underline")} title="Underline">
                    <Underline className="w-3.5 h-3.5" />
                  </Button>
                  <div className="w-px h-4 bg-border mx-1" />
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("justifyLeft")} title="Align Left">
                    <AlignLeft className="w-3.5 h-3.5" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("justifyCenter")} title="Align Center">
                    <AlignCenter className="w-3.5 h-3.5" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("justifyRight")} title="Align Right">
                    <AlignRight className="w-3.5 h-3.5" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => execFormat("insertUnorderedList")} title="Bullet List">
                    <List className="w-3.5 h-3.5" />
                  </Button>
                </div>

                {/* Clickable Placeholder Chips */}
                <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border-x text-[11px]">
                  <span className="text-muted-foreground font-medium mr-1">Insert Field:</span>
                  {PLACEHOLDERS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => insertPlaceholder(p.key)}
                      className="px-2 py-0.5 rounded bg-white border hover:bg-cyan-50 hover:border-cyan-400 text-slate-700 font-medium transition"
                    >
                      + {p.label}
                    </button>
                  ))}
                </div>

                {/* ContentEditable WYSIWYG */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) => updateTemplateField("body_html", e.currentTarget.innerHTML)}
                  className="min-h-[190px] p-4 border rounded-b-lg bg-white text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <Label className="text-xs">Footer Note / Terms</Label>
                <Input
                  className="h-9 mt-1"
                  value={(currentTemplate.footer_html || "").replace(/<[^>]+>/g, "")}
                  onChange={(e) => updateTemplateField("footer_html", `<p>${e.target.value}</p>`)}
                  placeholder="e.g. Thank you for storing with us."
                />
              </div>
            </div>

            {/* Right: Live Print Preview */}
            <div className="lg:col-span-5 bg-slate-100 border rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <Eye className="w-4 h-4 text-cyan-600" />
                Live Print Preview ({currentTemplate.paper_size})
              </div>

              <div
                className="bg-white border-2 rounded-xl p-5 shadow-md mx-auto"
                style={{
                  borderColor: currentTemplate.accent_color,
                  fontSize: `${currentTemplate.font_size || 13}px`,
                  maxWidth: currentTemplate.paper_size === "80mm" ? "310px" : "100%",
                }}
              >
                <div
                  className="text-center pb-3 mb-3 border-b-2 border-dashed"
                  style={{ borderColor: "#cbd5e1" }}
                >
                  {currentTemplate.show_logo && company.logo_data && (
                    <img src={company.logo_data} alt="Logo" className="h-12 mx-auto mb-2 object-contain" />
                  )}
                  <div className="font-extrabold text-base" style={{ color: currentTemplate.accent_color }}>
                    {company.company_name || "Cooling Warehouse Management"}
                  </div>
                  {company.address && <div className="text-[11px] text-slate-500">{company.address}</div>}
                  {(company.phone || company.email) && (
                    <div className="text-[11px] text-slate-500">
                      {[company.phone, company.email].filter(Boolean).join(" • ")}
                    </div>
                  )}
                  <div
                    className="mt-2 font-bold text-xs uppercase tracking-wide py-1 px-2 rounded inline-block text-white"
                    style={{ backgroundColor: currentTemplate.accent_color }}
                  >
                    {currentTemplate.header_title}
                  </div>
                  {currentTemplate.sub_header && (
                    <div className="text-[11px] text-slate-500 mt-1">{currentTemplate.sub_header}</div>
                  )}
                </div>

                <div
                  className="space-y-1.5 text-slate-800 leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: renderPreviewHtml(currentTemplate.body_html, company),
                  }}
                />

                {currentTemplate.footer_html && (
                  <div
                    className="mt-4 pt-2 border-t text-center text-[11px] text-slate-500"
                    dangerouslySetInnerHTML={{
                      __html: renderPreviewHtml(currentTemplate.footer_html, company),
                    }}
                  />
                )}

                {currentTemplate.show_signatures && (
                  <div className="grid grid-cols-3 gap-2 mt-8 text-[10px] text-slate-500 text-center">
                    <div className="border-t border-slate-400 pt-1">Storekeeper</div>
                    <div className="border-t border-slate-400 pt-1">Receiver</div>
                    <div className="border-t border-slate-400 pt-1">Gate Security</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: NUMBER SERIES */}
        {activeTab === "series" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {seriesList.map((s) => (
              <div key={s.series_key} className="bg-card border rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <h2 className="font-bold text-base">{s.label}</h2>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      {s.system_name} • {s.series_key}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-muted-foreground block">Next Preview</span>
                    <span className="inline-block px-2.5 py-1 rounded-md bg-slate-900 text-cyan-300 font-mono text-xs font-bold">
                      {s.mode === "manual" ? "MANUAL INPUT" : getNumberPreview(s)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Numbering Mode</Label>
                    <select
                      className="w-full h-9 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                      value={s.mode}
                      onChange={(e) => updateSeriesField(s.series_key, "mode", e.target.value)}
                    >
                      <option value="auto">Auto Generated</option>
                      <option value="manual">Manual Entry</option>
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs">Reset Frequency</Label>
                    <select
                      className="w-full h-9 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                      value={s.reset_type}
                      onChange={(e) => updateSeriesField(s.series_key, "reset_type", e.target.value)}
                      disabled={s.mode === "manual"}
                    >
                      <option value="monthly">Monthly Reset (YYYYMM)</option>
                      <option value="yearly">Yearly Reset (YYYY)</option>
                      <option value="never">Never Reset (Continuous)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <Label className="text-xs">Prefix</Label>
                    <Input
                      className="h-9 mt-1"
                      value={s.prefix}
                      onChange={(e) => updateSeriesField(s.series_key, "prefix", e.target.value)}
                      disabled={s.mode === "manual"}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Suffix</Label>
                    <Input
                      className="h-9 mt-1"
                      value={s.suffix}
                      onChange={(e) => updateSeriesField(s.series_key, "suffix", e.target.value)}
                      disabled={s.mode === "manual"}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Digits</Label>
                    <Input
                      type="number"
                      min={1}
                      max={8}
                      className="h-9 mt-1"
                      value={s.digits}
                      onChange={(e) => updateSeriesField(s.series_key, "digits", e.target.value)}
                      disabled={s.mode === "manual"}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Next Counter</Label>
                    <Input
                      type="number"
                      min={1}
                      className="h-9 mt-1"
                      value={s.next_number}
                      onChange={(e) => updateSeriesField(s.series_key, "next_number", e.target.value)}
                      disabled={s.mode === "manual"}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t">
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <Switch
                      checked={Boolean(s.include_period)}
                      onCheckedChange={(v) => updateSeriesField(s.series_key, "include_period", v)}
                      disabled={s.mode === "manual" || s.reset_type === "never"}
                    />
                    Include Year/Month in Number
                  </label>

                  <Button
                    size="sm"
                    onClick={() => handleSaveSeries(s)}
                    disabled={savingKey === s.series_key}
                    className="gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingKey === s.series_key ? "Saving..." : "Save Rule"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WarehouseLayout>
  );
}
