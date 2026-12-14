import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import api from "../api/axios";

const DEFAULT_ICON = "/portal-icon.svg";
const LOGO_CACHE_KEY = "portal-logo";

function setFavicon(logo) {
  const icon = document.querySelector('link[rel="icon"]');
  if (!icon) return;
  icon.removeAttribute("type");
  icon.href = logo ? `/uploads/${encodeURIComponent(logo)}` : DEFAULT_ICON;
}

export default function BrowserIdentity() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = pathname.startsWith("/warehouse")
      ? "Cooling Warehouse"
      : pathname === "/" || pathname === "/launcher" || pathname.startsWith("/superadmin")
        ? "Operations Portal"
        : "Container Yard";

    setFavicon(localStorage.getItem(LOGO_CACHE_KEY));
    let active = true;
    const updateLogo = () => {
      if (!localStorage.getItem("token")) return;
      api.get("/yard-settings").then(({ data }) => {
        if (!active) return;
        const logo = data?.logo || "";
        if (logo) localStorage.setItem(LOGO_CACHE_KEY, logo);
        else localStorage.removeItem(LOGO_CACHE_KEY);
        setFavicon(logo);
        window.dispatchEvent(new CustomEvent("portal-logo-updated", { detail: logo }));
      }).catch(() => {});
    };
    updateLogo();
    window.addEventListener("yard-settings-updated", updateLogo);
    return () => {
      active = false;
      window.removeEventListener("yard-settings-updated", updateLogo);
    };
  }, [pathname]);

  return null;
}
