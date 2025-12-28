import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { PageHeader } from "../components/ui/page-header";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Settings as SettingsIcon,
  Save,
  Upload,
  Building,
  DollarSign,
} from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "../hooks/use-toast";
import api from "../api/axios";

const Settings = () => {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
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

  // =============================
  // LOAD SETTINGS
  // =============================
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

  // =============================
  // HANDLE FILE CHANGE
  // =============================
  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  // =============================
  // SAVE SETTINGS
  // =============================
  const handleSave = async () => {
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();

      // Append text settings
      Object.keys(settings).forEach(key => {
        formData.append(key, settings[key]);
      });

      // Append logo if selected
      if (logoFile) {
        formData.append("logo", logoFile);
      }

      const res = await api.post("/yard-settings", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        },
      });

      // Update preview if new logo returned (optional, but good practice)
      if (res.data.logo) {
        setLogoPreview(`/uploads/${res.data.logo}`);
      }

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
      <PageHeader
        title="Settings"
        description="Configure your yard management system"
        icon={SettingsIcon}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-4xl space-y-8"
      >
        {/* ================= Yard Info ================= */}
        <div className="stat-card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10">
              <Building className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Yard Information</h3>
              <p className="text-sm text-muted-foreground">
                Basic details about your container yard
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label>Yard Name</Label>
              <Input
                value={settings.yardName}
                onChange={(e) =>
                  setSettings({ ...settings, yardName: e.target.value })
                }
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={settings.email}
                onChange={(e) =>
                  setSettings({ ...settings, email: e.target.value })
                }
              />
            </div>

            <div>
              <Label>Address</Label>
              <Input
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
              />
            </div>

            <div>
              <Label>Contact</Label>
              <Input
                value={settings.contact}
                onChange={(e) =>
                  setSettings({ ...settings, contact: e.target.value })
                }
              />
            </div>

            <div className="md:col-span-2">
              <Label>Logo</Label>
              <div className="flex items-center gap-4 mt-2">
                <div className="relative w-24 h-24 rounded-lg bg-muted flex items-center justify-center border-2 border-dashed overflow-hidden">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Yard Logo"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Building className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div className="space-y-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="w-full max-w-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Upload a logo image (PNG, JPG). Stored in frontend folder.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= Rates ================= */}
        <div className="stat-card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-success/10">
              <DollarSign className="w-5 h-5 text-success" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Rates & Charges</h3>
              <p className="text-sm text-muted-foreground">
                Configure pricing for services
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <InputField
              label="Ground Rent (20ft) / Day"
              value={settings.groundRent20ft}
              onChange={(v) =>
                setSettings({ ...settings, groundRent20ft: v })
              }
            />

            <InputField
              label="Ground Rent (40ft) / Day"
              value={settings.groundRent40ft}
              onChange={(v) =>
                setSettings({ ...settings, groundRent40ft: v })
              }
            />

            <InputField
              label="Plugging Rate / Hour"
              value={settings.pluggingRate}
              onChange={(v) =>
                setSettings({ ...settings, pluggingRate: v })
              }
            />

            <InputField
              label="Overstay Threshold (Days)"
              value={settings.overstayDays}
              onChange={(v) =>
                setSettings({ ...settings, overstayDays: v })
              }
            />

            <div>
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
        </div>

        {/* ================= Save ================= */}
        <div className="flex justify-end">
          <Button size="lg" onClick={handleSave} className="gap-2">
            <Save className="w-4 h-4" />
            Save Settings
          </Button>
        </div>
      </motion.div>
    </MainLayout>
  );
};

// ================= Helper =================
const InputField = ({ label, value, onChange }) => (
  <div>
    <Label>{label}</Label>
    <Input
      type="number"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

export default Settings;
