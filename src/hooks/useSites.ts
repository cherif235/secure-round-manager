/**
 * Hook pour récupérer les sites et checkpoints depuis Supabase.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Site, Checkpoint } from '@/types/security';

interface DbCheckpoint {
  id: string;
  site_id: string;
  name: string;
  order: number;
  lat: number;
  lng: number;
  qr_code: string | null;
  photo_required: boolean;
}

interface DbSite {
  id: string;
  name: string;
  address: string;
  checkpoints: DbCheckpoint[];
}

/**
 * Transforme un checkpoint de la base de données vers le format de l'application.
 */
function mapDbCheckpointToApp(dbCp: DbCheckpoint): Checkpoint {
  return {
    id: dbCp.id,
    name: dbCp.name,
    order: dbCp.order,
    lat: dbCp.lat,
    lng: dbCp.lng,
    qrCode: dbCp.qr_code ?? undefined,
    photoRequired: dbCp.photo_required,
    status: 'pending',
  };
}

/**
 * Transforme un site de la base de données vers le format de l'application.
 */
function mapDbSiteToApp(dbSite: DbSite): Site {
  return {
    id: dbSite.id,
    name: dbSite.name,
    address: dbSite.address,
    checkpoints: dbSite.checkpoints
      .sort((a, b) => a.order - b.order)
      .map(mapDbCheckpointToApp),
  };
}

/**
 * Récupère tous les sites avec leurs checkpoints.
 */
async function fetchSites(): Promise<Site[]> {
  // Fetch sites AND checkpoints in PARALLEL for speed
  const [sitesResult, checkpointsResult] = await Promise.all([
    supabase.from('sites').select('id, name, address'),
    supabase.from('checkpoints')
      .select('id, site_id, name, "order", lat, lng, qr_code, photo_required')
      .order('order', { ascending: true })
  ]);

  if (sitesResult.error) {
    console.error('Erreur lors du chargement des sites:', sitesResult.error);
    throw sitesResult.error;
  }

  if (!sitesResult.data || sitesResult.data.length === 0) {
    return [];
  }

  if (checkpointsResult.error) {
    console.error('Erreur lors du chargement des checkpoints:', checkpointsResult.error);
    throw checkpointsResult.error;
  }

  // Grouper les checkpoints par site
  const checkpointsBySite = new Map<string, DbCheckpoint[]>();
  
  (checkpointsResult.data || []).forEach((cp) => {
    const existing = checkpointsBySite.get(cp.site_id) || [];
    existing.push({
      id: cp.id,
      site_id: cp.site_id,
      name: cp.name,
      order: cp.order,
      lat: cp.lat,
      lng: cp.lng,
      qr_code: cp.qr_code,
      photo_required: cp.photo_required,
    });
    checkpointsBySite.set(cp.site_id, existing);
  });

  // Assembler les sites avec leurs checkpoints
  const sites: Site[] = sitesResult.data.map((site) => {
    const dbSite: DbSite = {
      id: site.id,
      name: site.name,
      address: site.address,
      checkpoints: checkpointsBySite.get(site.id) || [],
    };
    return mapDbSiteToApp(dbSite);
  });

  return sites;
}

/**
 * Hook React pour utiliser les sites.
 */
export function useSites() {
  return useQuery({
    queryKey: ['sites'],
    queryFn: fetchSites,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes (anciennement cacheTime)
  });
}

/**
 * Récupère un site spécifique par son ID.
 */
export function useSite(siteId: string | undefined) {
  const { data: sites, ...rest } = useSites();
  
  const site = sites?.find(s => s.id === siteId);
  
  return {
    ...rest,
    data: site,
  };
}
