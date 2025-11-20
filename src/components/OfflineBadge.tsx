import { WifiOff } from 'lucide-react';
import { Badge } from './ui/badge';

export const OfflineBadge = () => {
  return (
    <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
      <WifiOff className="w-3 h-3 mr-1" />
      Hors ligne – données en attente
    </Badge>
  );
};
