import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MainLayout } from "../../components/layouts/MainLayout";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Save,
  Building,
  DollarSign,
  Home,
  ChevronRight,
} from "lucide-react";
import { useToast } from "../../hooks/use-toast";
import api from "../../api/axios";

const Settings = () => {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [settings, setSettings] = useState({
    yardName: "",
    address: "",
    contact: "",
    email: "",
    groundRent20ft: "",
    groundRent40ft: "",
    pluggingRate: "",
    overstayDays: "",
    currency: "LKR",
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const token = localStorage.getItem("token");
        const { data } = await api.get("/yard-settings", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (data) {
          setSettings({
            yardName: data.yard_name || "",
            address: data.address || "",
            contact: data.contact || "",
            email: data.email || "",
            groundRent20ft: data.ground_rent_20ft || "",
            groundRent40ft: data.ground_rent_40ft || "",
            pluggingRate: data.plugging_rate || "",
            overstayDays: data.overstay_days || "",
            currency: data.currency || "LKR",
          });

          if (data.logo) {
            setLogoPreview(`/uploads/${data.logo}`);
          }
        }
      } catch (error) {
        console.error(error);
        toast({
          title: "Error",
          description: "Failed to load settings",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [toast]);

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();

      Object.keys(settings).forEach((key) => {
        formData.append(key, settings[key]);
      });

      if (logoFile) {
        formData.append("logo", logoFile);
      }

      const res = await api.post("/yard-settings", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data.logo) {
        setLogoPreview(`/uploads/${res.data.logo}`);
      }
      window.dispatchEvent(new Event("yard-settings-updated"));

      toast({
        title: "Settings Saved",
        description: "Your settings have been updated successfully.",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="p-6 text-muted-foreground">Loading settings...</div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="cyms-container-page incoming-page mx-auto max-w-7xl space-y-2 text-slate-800 [&_.incoming-header]:border-l-[#22b8dd] [&_.incoming-breadcrumb_a:hover]:text-sky-600 [&_.incoming-header_.incoming-register-button]:bg-[linear-gradient(135deg,#2589e8,#0fb9d0)] [&_.incoming-header_.incoming-register-button:hover]:bg-[#168fc1]">
        <section className="incoming-header [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
          <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
            <div>
              <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600">
                <Link to="/dashboard" aria-label="Dashboard">
                  <Home size={16} />
                </Link>
                <ChevronRight size={14} />
                <span>Settings</span>
              </nav>
              <h1>Settings</h1>
              <p>Configure your yard management system.</p>
            </div>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="incoming-register-button gap-2"
            >
              <Save size={16} /> {saving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </section>

        <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="cyms-container-icon [background:#e5f7fc] [color:#0891b2] flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <Building size={17} />
            </span>
            <div>
              <h3 className="text-base font-semibold">Yard Information</h3>
              <p className="text-xs text-slate-500">
                Basic details about your container yard
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Yard Name</Label>
              <Input
                value={settings.yardName}
                onChange={(e) =>
                  setSettings({ ...settings, yardName: e.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={settings.email}
                onChange={(e) =>
                  setSettings({ ...settings, email: e.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Contact</Label>
              <Input
                value={settings.contact}
                onChange={(e) =>
                  setSettings({ ...settings, contact: e.target.value })
                }
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label>Logo</Label>
              <div className="mt-2 flex items-center gap-4">
                <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-slate-200 bg-slate-50">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Yard Logo"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Building className="h-8 w-8 text-slate-400" />
                  )}
                </div>
                <div className="space-y-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="w-full max-w-xs"
                  />
                  <p className="text-xs text-slate-500">
                    Upload a logo image (PNG, JPG). Stored in frontend folder.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="cyms-container-icon [background:#e5f7fc] [color:#0891b2] flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
              <DollarSign size={17} />
            </span>
            <div>
              <h3 className="text-base font-semibold">Rates & Charges</h3>
              <p className="text-xs text-slate-500">
                Configure pricing for services
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <InputField
              label="Ground Rent (20ft) / Day"
              value={settings.groundRent20ft}
              onChange={(v) => setSettings({ ...settings, groundRent20ft: v })}
            />

            <InputField
              label="Ground Rent (40ft) / Day"
              value={settings.groundRent40ft}
              onChange={(v) => setSettings({ ...settings, groundRent40ft: v })}
            />

            <InputField
              label="Plugging Rate / Hour"
              value={settings.pluggingRate}
              onChange={(v) => setSettings({ ...settings, pluggingRate: v })}
            />

            <InputField
              label="Overstay Threshold (Days)"
              value={settings.overstayDays}
              onChange={(v) => setSettings({ ...settings, overstayDays: v })}
            />

            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select
                value={settings.currency}
                onValueChange={(value) =>
                  setSettings({ ...settings, currency: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LKR">LKR (Rs.)</SelectItem>
                  <SelectItem value="INR">INR (₹)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
};

const InputField = ({ label, value, onChange }) => (
  <div className="space-y-1.5">
    <Label>{label}</Label>
    <Input
      type="number"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

export default Settings;
