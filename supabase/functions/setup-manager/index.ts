import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// This function is PERMANENTLY DISABLED
// The manager account has already been created
// No new manager accounts can be created through this endpoint
serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Always return error - function is disabled
  console.log("setup-manager called but function is permanently disabled");
  
  return new Response(
    JSON.stringify({ 
      error: "Cette fonction est désactivée. Le compte manager a déjà été créé." 
    }),
    { 
      status: 403, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    }
  );
});
