import React from "react";
import { useLocation } from "react-router-dom";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useToast } from "../../hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "./toast";

export function Toaster() {
  const { toasts } = useToast();
  const { pathname } = useLocation();
  const darkPortal = pathname === "/launcher" || pathname === "/" || pathname === "/auth";

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props} className={darkPortal ? (props.variant === "destructive" ? "!items-start !justify-start !gap-3 !space-x-0 !rounded-xl !border-red-400/30 !bg-[#221a28] !p-4 !pr-10 !text-slate-100 !shadow-2xl" : "!items-start !justify-start !gap-3 !space-x-0 !rounded-xl !border-[#31465c] !bg-[#121f30] !p-4 !pr-10 !text-slate-100 !shadow-2xl") : undefined}>
            {darkPortal && <span aria-hidden="true" className={props.variant === "destructive" ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-400/10 text-red-400" : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400"}>{props.variant === "destructive" ? <CircleAlert size={18} /> : <CircleCheck size={18} />}</span>}
            <div className="grid min-w-0 gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && <ToastDescription className={darkPortal ? "text-slate-300" : undefined}>{description}</ToastDescription>}
            </div>
            {action}
            <ToastClose className={darkPortal ? "!text-slate-400 hover:!text-white" : undefined} />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
