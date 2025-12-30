/**
 * =============================================================================
 * COMPOSANT TOASTER - Notifications Toast KGS
 * =============================================================================
 * 
 * Notifications stylisées avec le thème premium KGS.
 * Utilisé pour les messages de succès, erreur, info dans toute l'application.
 * 
 * @author KGS Sécurité
 * @version 1.0.0
 * =============================================================================
 */

import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";
import { CheckCircle2, XCircle, AlertTriangle, Info } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/**
 * Composant Toaster personnalisé avec style KGS premium
 * - Fond glassmorphism avec bordure gradient
 * - Icônes colorées selon le type de message
 * - Animations fluides
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      duration={3000}
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card/95 group-[.toaster]:backdrop-blur-xl group-[.toaster]:text-foreground group-[.toaster]:border group-[.toaster]:border-primary/20 group-[.toaster]:shadow-lg group-[.toaster]:shadow-primary/10 group-[.toaster]:rounded-xl",
          title: "group-[.toast]:font-semibold group-[.toast]:text-foreground",
          description: "group-[.toast]:text-muted-foreground group-[.toast]:text-sm",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:rounded-lg group-[.toast]:font-medium group-[.toast]:shadow-md",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:rounded-lg",
          success: "group-[.toaster]:!bg-success/10 group-[.toaster]:!border-success/30 group-[.toaster]:!text-foreground [&>svg]:!text-success",
          error: "group-[.toaster]:!bg-danger/10 group-[.toaster]:!border-danger/30 group-[.toaster]:!text-foreground [&>svg]:!text-danger",
          warning: "group-[.toaster]:!bg-warning/10 group-[.toaster]:!border-warning/30 group-[.toaster]:!text-foreground [&>svg]:!text-warning",
          info: "group-[.toaster]:!bg-primary/10 group-[.toaster]:!border-primary/30 group-[.toaster]:!text-foreground [&>svg]:!text-primary",
        },
      }}
      icons={{
        success: <CheckCircle2 className="h-5 w-5 text-success" />,
        error: <XCircle className="h-5 w-5 text-danger" />,
        warning: <AlertTriangle className="h-5 w-5 text-warning" />,
        info: <Info className="h-5 w-5 text-primary" />,
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
