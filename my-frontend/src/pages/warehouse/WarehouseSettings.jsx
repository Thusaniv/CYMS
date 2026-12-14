import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { useToast } from "../../hooks/use-toast";
import {
  Save,
  Building2,
  LayoutTemplate,
  Hash,
  Upload,
  Trash2,
  Home,
  ChevronRight,
  Plus,
  Star,
  Pencil,
  X,
  Scale,
  MapPin,
  Tags,
} from "lucide-react";

const DOC_TYPE_OPTIONS = [
  { value: "gate_pass_in", label: "Cooling Store IN Token" },
  { value: "gate_pass_out", label: "Outbound Gate Pass (Path 1 & 2)" },
  { value: "path3_receipt", label: "Customer Release Receipt (Path 3)" },
  { value: "temp_invoice", label: "Temporary / Proforma Token Invoice" },
  { value: "rent_receipt", label: "Storage Rent / Advance Receipt" },
];

const DOC_TYPE_LABELS = {
  gate_pass_in: "Cooling Store IN Token",
  gate_pass_out: "Outbound Gate Pass (Path 1 & 2)",
  path3_receipt: "Customer Release Receipt (Path 3)",
  temp_invoice: "Temporary / Proforma Token Invoice",
  rent_receipt: "Storage Rent / Advance Receipt",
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

  // Print templates (Visual Designer formats)
  const [templates, setTemplates] = useState([]);
  const [showNewForm, setShowNewForm] = useState(false);
  const [creatingTpl, setCreatingTpl] = useState(false);
  const [newTpl, setNewTpl] = useState({
    title: "",
    doc_type: "gate_pass_in",
    paper_size: "A4",
    orientation: "portrait",
    custom_w: "210",
    custom_h: "148",
  });

  // Number series
  const [seriesList, setSeriesList] = useState([]);
  const [savingKey, setSavingKey] = useState(null);

  // Units
  const [units, setUnits] = useState([]);
  const [newUnitLabel, setNewUnitLabel] = useState("");
  const [savingUnit, setSavingUnit] = useState(false);

  // Rooms / Locations
  const [rooms, setRooms] = useState([]);
  const [newRoom, setNewRoom] = useState({ name: "", default_temp: "-18°C" });
  const [savingRoom, setSavingRoom] = useState(false);

  // Categories
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  const loadAll = async () => {
    try {
      const [compRes, tplRes, nsRes, unitRes, roomRes, catRes] = await Promise.all([
        api.get("/warehouse/company-settings"),
        api.get("/warehouse/print-templates"),
        api.get("/warehouse/number-series"),
        api.get("/warehouse/units"),
        api.get("/warehouse/rooms"),
        api.get("/warehouse/categories"),
      ]);
      setCompany(compRes.data || {});
      setTemplates((tplRes.data || []).filter((t) => t.template_key !== "report_header"));
      setSeriesList(nsRes.data || []);
      setUnits(unitRes.data || []);
      setRooms(roomRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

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

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    if (!newTpl.title.trim()) {
      toast({ title: "Required", description: "Please enter a format title", variant: "destructive" });
      return;
    }
    let resolvedPaperSize = newTpl.paper_size;
    if (newTpl.paper_size === "Custom") {
      const w = Math.max(40, Math.min(1000, Number(newTpl.custom_w) || 0));
      const h = Math.max(40, Math.min(1000, Number(newTpl.custom_h) || 0));
      if (!w || !h) {
        toast({ title: "Required", description: "Enter valid custom width and height in mm", variant: "destructive" });
        return;
      }
      resolvedPaperSize = `${w}x${h}mm`;
    }
    setCreatingTpl(true);
    try {
      const res = await api.post("/warehouse/print-templates", {
        title: newTpl.title.trim(),
        doc_type: newTpl.doc_type,
        paper_size: resolvedPaperSize,
        orientation: newTpl.orientation,
      });
      toast({ title: "Created", description: "New visual print format created" });
      setShowNewForm(false);
      setNewTpl({ title: "", doc_type: "gate_pass_in", paper_size: "A4", orientation: "portrait", custom_w: "210", custom_h: "148" });
      navigate(`/warehouse/print-designer?template=${res.data.template_key}`);
    } catch {
      toast({ title: "Error", description: "Failed to create print format", variant: "destructive" });
    } finally {
      setCreatingTpl(false);
    }
  };

  const handleSetDefault = async (key) => {
    try {
      await api.patch(`/warehouse/print-templates/${key}/default`);
      toast({ title: "Updated", description: "Default print format updated" });
      loadAll();
    } catch {
      toast({ title: "Error", description: "Failed to set default format", variant: "destructive" });
    }
  };

  const handleDeleteTemplate = async (key, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      await api.delete(`/warehouse/print-templates/${key}`);
      toast({ title: "Deleted", description: `${title} removed` });
      loadAll();
    } catch (err) {
      toast({
        title: "Cannot Delete",
        description: err.response?.data?.message || "Failed to delete format",
        variant: "destructive",
      });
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

  const handleCreateUnit = async (e) => {
    e.preventDefault();
    if (!newUnitLabel.trim()) {
      toast({ title: "Required", description: "Please enter a unit name", variant: "destructive" });
      return;
    }
    setSavingUnit(true);
    try {
      await api.post("/warehouse/units", { label: newUnitLabel.trim() });
      setNewUnitLabel("");
      toast({ title: "Added", description: "Unit added successfully" });
      loadAll();
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to add unit", variant: "destructive" });
    } finally {
      setSavingUnit(false);
    }
  };

  const handleDeleteUnit = async (unit) => {
    if (!window.confirm(`Delete unit "${unit.label}"?`)) return;
    try {
      await api.delete(`/warehouse/units/${unit.id}`);
      toast({ title: "Deleted", description: `${unit.label} removed` });
      loadAll();
    } catch {
      toast({ title: "Error", description: "Failed to delete unit", variant: "destructive" });
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!newRoom.name.trim()) {
      toast({ title: "Required", description: "Please enter a room / rack name", variant: "destructive" });
      return;
    }
    setSavingRoom(true);
    try {
      await api.post("/warehouse/rooms", newRoom);
      setNewRoom({ name: "", default_temp: "-18°C" });
      toast({ title: "Added", description: "Room / location added" });
      loadAll();
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to add room", variant: "destructive" });
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (room) => {
    if (!window.confirm(`Delete "${room.name}"?`)) return;
    try {
      await api.delete(`/warehouse/rooms/${room.id}`);
      toast({ title: "Deleted", description: `${room.name} removed` });
      loadAll();
    } catch {
      toast({ title: "Error", description: "Failed to delete room", variant: "destructive" });
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      toast({ title: "Required", description: "Please enter a category name", variant: "destructive" });
      return;
    }
    setSavingCategory(true);
    try {
      await api.post("/warehouse/categories", { name: newCategoryName.trim() });
      setNewCategoryName("");
      toast({ title: "Added", description: "Category added" });
      loadAll();
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to add category", variant: "destructive" });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/warehouse/categories/${cat.id}`);
      toast({ title: "Deleted", description: `${cat.name} removed` });
      loadAll();
    } catch {
      toast({ title: "Error", description: "Failed to delete category", variant: "destructive" });
    }
  };

  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl space-y-4 [&_input:not([type=file]):not([type=checkbox]):not([type=radio])]:!h-8 [&_input:not([type=file]):not([type=checkbox]):not([type=radio])]:!text-xs [&_select]:!h-8 [&_select]:!text-xs">
        {/* Mudith-style Clean Header + Breadcrumb */}
        <section className="incoming-header rounded-xl border border-slate-200 border-l-4 border-l-violet-500 bg-white px-5 py-4 shadow-sm [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:text-slate-900 [&_p]:mt-1 [&_p]:text-xs [&_p]:text-slate-500">
          <div className="incoming-header-row flex flex-wrap items-center justify-between gap-3.5">
            <div>
              <nav aria-label="Breadcrumb" className="incoming-breadcrumb mb-[7px] flex items-center gap-2 text-[11px] font-medium text-slate-500 [&_a]:text-slate-400 [&_a:hover]:text-violet-600">
                <Link to="/warehouse/dashboard" aria-label="Warehouse dashboard">
                  <Home size={16} />
                </Link>
                <ChevronRight size={14} />
                <span>Settings &amp; Print</span>
              </nav>
              <h1>Settings &amp; Print</h1>
              <p>Manage company details, no-code print formats and number series.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "company", label: "Company Details", icon: Building2 },
                { id: "print", label: "Visual Print Formats", icon: LayoutTemplate },
                { id: "series", label: "Number Series", icon: Hash },
                { id: "units", label: "Units", icon: Scale },
                { id: "rooms", label: "Rooms / Locations", icon: MapPin },
                { id: "categories", label: "Categories", icon: Tags },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    activeTab === t.id
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50"
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* TAB 1: COMPANY DETAILS */}
        {activeTab === "company" && (
          <form onSubmit={handleSaveCompany} className="incoming-list rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-sm space-y-5 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Company Details Control</h2>
                <p className="text-xs text-slate-500">
                  These details and logo appear automatically on all Gate Passes, Tokens, Receipts, and Reports.
                </p>
              </div>
              <Button type="submit" disabled={savingCompany} className="h-8 px-3 text-xs gap-1.5 bg-slate-900 hover:bg-slate-800 text-white">
                <Save className="w-3.5 h-3.5" />
                {savingCompany ? "Saving..." : "Save Company Details"}
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Company / Warehouse Name *</Label>
                  <Input
                    required
                    className="mt-1 border-slate-300 bg-white"
                    value={company.company_name || ""}
                    onChange={(e) => setCompany({ ...company, company_name: e.target.value })}
                    placeholder="e.g. ABC Cold Storage (Pvt) Ltd"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tagline / Subtitle</Label>
                  <Input
                    className="mt-1 border-slate-300 bg-white"
                    value={company.tagline || ""}
                    onChange={(e) => setCompany({ ...company, tagline: e.target.value })}
                    placeholder="e.g. Cold Storage & Logistics"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Phone / Hotline</Label>
                  <Input
                    className="mt-1 border-slate-300 bg-white"
                    value={company.phone || ""}
                    onChange={(e) => setCompany({ ...company, phone: e.target.value })}
                    placeholder="e.g. +94 11 234 5678"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Email</Label>
                  <Input
                    className="mt-1 border-slate-300 bg-white"
                    value={company.email || ""}
                    onChange={(e) => setCompany({ ...company, email: e.target.value })}
                    placeholder="e.g. info@company.lk"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Website</Label>
                  <Input
                    className="mt-1 border-slate-300 bg-white"
                    value={company.website || ""}
                    onChange={(e) => setCompany({ ...company, website: e.target.value })}
                    placeholder="e.g. www.company.lk"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tax / Business Reg No</Label>
                  <Input
                    className="mt-1 border-slate-300 bg-white"
                    value={company.tax_reg_no || ""}
                    onChange={(e) => setCompany({ ...company, tax_reg_no: e.target.value })}
                    placeholder="e.g. PV-12345"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs font-semibold text-slate-700">Full Address</Label>
                  <Input
                    className="mt-1 border-slate-300 bg-white"
                    value={company.address || ""}
                    onChange={(e) => setCompany({ ...company, address: e.target.value })}
                    placeholder="e.g. No 45, Port Access Road, Colombo 15"
                  />
                </div>
              </div>

              {/* Company Logo Upload */}
              <div className="lg:col-span-4 border border-slate-300 rounded-xl p-4 bg-slate-50 space-y-3 text-center">
                <Label className="text-xs font-semibold text-slate-700 block">Company Logo</Label>
                <div className="h-32 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center overflow-hidden p-2">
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

        {/* TAB 2: VISUAL PRINT FORMATS MANAGER */}
        {activeTab === "print" && (
          <div className="incoming-list rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-sm space-y-5 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Visual Print Formats</h2>
                <p className="text-xs text-slate-500">
                  Design drag-and-drop layouts for any paper size. Each document uses its Default format when printing.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setShowNewForm((v) => !v)}
                className="h-8 px-3 text-xs gap-1.5 bg-slate-900 hover:bg-slate-800 text-white"
              >
                {showNewForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {showNewForm ? "Cancel" : "New Print Format"}
              </Button>
            </div>

            {showNewForm && (
              <form
                onSubmit={handleCreateTemplate}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
              >
                <div className="sm:col-span-2">
                  <Label className="text-xs">Format Title *</Label>
                  <Input
                    className="h-9 mt-1 bg-white"
                    placeholder="e.g. Cooling IN - 80mm Thermal"
                    value={newTpl.title}
                    onChange={(e) => setNewTpl((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Document Type</Label>
                  <select
                    className="w-full h-9 mt-1 rounded-md border border-input bg-white px-2.5 text-xs"
                    value={newTpl.doc_type}
                    onChange={(e) => setNewTpl((p) => ({ ...p, doc_type: e.target.value }))}
                  >
                    {DOC_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Paper</Label>
                    <select
                      className="w-full h-9 mt-1 rounded-md border border-input bg-white px-2 text-xs"
                      value={newTpl.paper_size}
                      onChange={(e) => setNewTpl((p) => ({ ...p, paper_size: e.target.value }))}
                    >
                      <option value="A4">A4</option>
                      <option value="A5">A5</option>
                      <option value="80mm">80mm</option>
                      <option value="Custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-xs">Orientation</Label>
                    <select
                      className="w-full h-9 mt-1 rounded-md border border-input bg-white px-2 text-xs"
                      value={newTpl.orientation}
                      onChange={(e) => setNewTpl((p) => ({ ...p, orientation: e.target.value }))}
                    >
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" disabled={creatingTpl} className="h-8 px-3 text-xs bg-slate-900 hover:bg-slate-800 text-white">
                  {creatingTpl ? "Creating..." : "Create & Design"}
                </Button>

                {newTpl.paper_size === "Custom" && (
                  <div className="sm:col-span-5 flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200">
                    <span className="text-xs font-medium text-slate-700">Custom Paper Size (mm):</span>
                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs text-slate-500">Width</Label>
                      <Input
                        type="number"
                        min={40}
                        max={1000}
                        className="h-8 w-24 bg-white text-xs"
                        value={newTpl.custom_w}
                        onChange={(e) => setNewTpl((p) => ({ ...p, custom_w: e.target.value }))}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                    <span className="text-xs text-slate-400">×</span>
                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs text-slate-500">Height</Label>
                      <Input
                        type="number"
                        min={40}
                        max={1000}
                        className="h-8 w-24 bg-white text-xs"
                        value={newTpl.custom_h}
                        onChange={(e) => setNewTpl((p) => ({ ...p, custom_h: e.target.value }))}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                )}
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {templates.map((t) => {
                const docKey = t.doc_type || t.template_key;
                const elCount = Array.isArray(t.layout_json) ? t.layout_json.length : 0;
                const isDef = Boolean(t.is_default);
                return (
                  <div
                    key={t.template_key}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition ${
                      isDef ? "border-slate-900 bg-slate-50/60" : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-medium text-slate-500">
                            {DOC_TYPE_LABELS[docKey] || docKey}
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{t.title}</h3>
                        </div>
                        {isDef && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 shrink-0">
                            <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                            Default
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                        <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium">
                          {t.paper_size || "A4"} • {t.orientation || "portrait"}
                        </span>
                        <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5">
                          {elCount} visual elements
                        </span>
                      </div>

                      <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 cursor-pointer">
                        <span className="font-medium">Auto-ask to print on save</span>
                        <input
                          type="checkbox"
                          checked={t.auto_prompt_print !== false}
                          onChange={async (e) => {
                            const next = e.target.checked;
                            setTemplates((prev) =>
                              prev.map((item) =>
                                item.template_key === t.template_key
                                  ? { ...item, auto_prompt_print: next }
                                  : item
                              )
                            );
                            try {
                              await api.patch(`/warehouse/print-templates/${t.template_key}/auto-prompt`, {
                                auto_prompt_print: next,
                              });
                              toast({
                                title: "Saved",
                                description: `${t.title}: auto-print prompt ${next ? "enabled" : "disabled"}`,
                              });
                            } catch {
                              toast({
                                title: "Error",
                                description: "Failed to update setting",
                                variant: "destructive",
                              });
                            }
                          }}
                          className="h-3.5 w-3.5 rounded border-slate-300"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => navigate(`/warehouse/print-designer?template=${t.template_key}`)}
                        className="flex-1 h-8 gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Open Designer
                      </Button>
                      {!isDef && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleSetDefault(t.template_key)}
                          className="h-8 text-xs border-slate-300"
                        >
                          Set Default
                        </Button>
                      )}
                      {!isDef && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteTemplate(t.template_key, t.title)}
                          className="h-8 px-2.5 text-rose-600 border-slate-300 hover:bg-rose-50"
                          title="Delete Format"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: NUMBER SERIES */}
        {activeTab === "series" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {seriesList.map((s) => (
              <div key={s.series_key} className="incoming-list rounded-xl border border-slate-300 bg-white p-5 shadow-sm space-y-4 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <h2 className="font-bold text-base">{s.label}</h2>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      {s.system_name} • {s.series_key}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-muted-foreground block">Next Preview</span>
                    <span className="inline-block px-2.5 py-1 rounded-md bg-slate-900 text-violet-300 font-mono text-xs font-bold">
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
                      className="data-[state=checked]:bg-violet-600"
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
                    className="h-8 px-3 text-xs gap-1.5 bg-slate-900 text-white hover:bg-slate-800"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingKey === s.series_key ? "Saving..." : "Save Rule"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: UNITS */}
        {activeTab === "units" && (
          <div className="incoming-list rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-sm space-y-5 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Units of Measurement</h2>
                <p className="text-xs text-slate-500">
                  Manage units (e.g. Boxes, Kg, Cartons, Tons, Trays) used in Item Master and Cooling Store IN.
                </p>
              </div>
              <form onSubmit={handleCreateUnit} className="flex items-center gap-2">
                <Input
                  className="h-9 w-52"
                  placeholder="e.g. Cartons, Tons, Pieces"
                  value={newUnitLabel}
                  onChange={(e) => setNewUnitLabel(e.target.value)}
                />
                <Button type="submit" disabled={savingUnit} className="h-8 px-3 text-xs gap-1.5 bg-slate-900 hover:bg-slate-800 text-white">
                  <Plus className="w-3.5 h-3.5" />
                  {savingUnit ? "Adding..." : "Add Unit"}
                </Button>
              </form>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {units.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{u.label}</div>
                    <div className="text-[11px] text-slate-500">{u.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteUnit(u)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    title={`Delete ${u.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: ROOMS / LOCATIONS */}
        {activeTab === "rooms" && (
          <div className="incoming-list rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Cooling Rooms &amp; Rack Locations</h2>
                <p className="text-xs text-slate-500">
                  Configure room/rack locations (with optional default cooling temp) for Cooling Store IN and Inventory dropdowns.
                </p>
              </div>
              <form onSubmit={handleCreateRoom} className="flex flex-wrap items-center gap-2">
                <Input
                  className="h-9 w-52"
                  placeholder="e.g. Room A - Rack 3"
                  value={newRoom.name}
                  onChange={(e) => setNewRoom((p) => ({ ...p, name: e.target.value }))}
                />
                <Input
                  className="h-9 w-28"
                  placeholder="-18°C"
                  value={newRoom.default_temp}
                  onChange={(e) => setNewRoom((p) => ({ ...p, default_temp: e.target.value }))}
                />
                <Button type="submit" disabled={savingRoom} className="h-9 gap-1.5 bg-slate-900 hover:bg-slate-800 text-white">
                  <Plus className="w-4 h-4" />
                  {savingRoom ? "Adding..." : "Add Room"}
                </Button>
              </form>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {rooms.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{r.name}</div>
                    <div className="text-[11px] text-slate-500">Temp: {r.default_temp || "—"}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRoom(r)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    title={`Delete ${r.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: CATEGORIES */}
        {activeTab === "categories" && (
          <div className="incoming-list rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Item Categories</h2>
                <p className="text-xs text-slate-500">
                  Manage categories (e.g. Seafood, Meat &amp; Poultry, Dairy) used in Item Master and Cooling Store IN.
                </p>
              </div>
              <form onSubmit={handleCreateCategory} className="flex items-center gap-2">
                <Input
                  className="h-9 w-52"
                  placeholder="e.g. Frozen Snacks"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />
                <Button type="submit" disabled={savingCategory} className="h-9 gap-1.5 bg-slate-900 hover:bg-slate-800 text-white">
                  <Plus className="w-4 h-4" />
                  {savingCategory ? "Adding..." : "Add Category"}
                </Button>
              </form>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="text-sm font-semibold text-slate-900">{c.name}</div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    title={`Delete ${c.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </WarehouseLayout>
  );
}
