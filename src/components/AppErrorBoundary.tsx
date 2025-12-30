import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  children: React.ReactNode;
};

type State = {
  hasError: boolean;
  errorMessage?: string;
};

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : "Erreur inconnue",
    };
  }

  componentDidCatch(error: unknown) {
    // Log minimal (sans données sensibles)
    console.error("[AppErrorBoundary]", error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-background p-4">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>Une erreur est survenue</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Lapplication a rencontr un problme et a arrt laffichage.
              </p>
              {this.state.errorMessage && (
                <p className="text-xs text-muted-foreground break-words">
                  Dtail: {this.state.errorMessage}
                </p>
              )}
              <Button className="w-full" onClick={this.handleReload}>
                Recharger
              </Button>
            </CardContent>
          </Card>
        </main>
      );
    }

    return this.props.children;
  }
}
