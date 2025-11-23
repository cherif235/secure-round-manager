import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { memo, useMemo } from 'react';

interface DashboardChartsProps {
  reports: Array<{
    date: string;
    siteName: string;
    checkpointsCompleted: number;
    checkpointsTotal: number;
    incidentsCount: number;
    status: string;
  }>;
}

export const DashboardCharts = memo(({ reports }: DashboardChartsProps) => {
  // Données par jour (7 derniers jours)
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push(date.toISOString().split('T')[0]);
    }
    return days;
  };

  const dailyData = getLast7Days().map(date => {
    const dayReports = reports.filter(r => r.date === date);
    return {
      date: new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
      shifts: dayReports.length,
      incidents: dayReports.reduce((sum, r) => sum + r.incidentsCount, 0),
      taux: dayReports.length > 0 
        ? Math.round((dayReports.reduce((sum, r) => sum + (r.checkpointsCompleted / r.checkpointsTotal), 0) / dayReports.length) * 100)
        : 0
    };
  });

  // Données par site
  const siteStats = reports.reduce((acc, report) => {
    const existing = acc.find(s => s.name === report.siteName);
    if (existing) {
      existing.shifts += 1;
      existing.incidents += report.incidentsCount;
    } else {
      acc.push({
        name: report.siteName.split(' ').slice(0, 2).join(' '), // Nom court
        shifts: 1,
        incidents: report.incidentsCount
      });
    }
    return acc;
  }, [] as Array<{ name: string; shifts: number; incidents: number }>);

  // Données statut (pie chart)
  const statusData = [
    { 
      name: 'Terminés', 
      value: reports.filter(r => r.status === 'completed').length,
      color: 'hsl(var(--success))'
    },
    { 
      name: 'En attente', 
      value: reports.filter(r => r.status === 'pending').length,
      color: 'hsl(var(--warning))'
    }
  ];

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 animate-fade-in">
      {/* Graphique activité quotidienne */}
      <Card className="glass-effect border-primary/20 col-span-1 lg:col-span-2">
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg md:text-xl font-display">Activité des 7 derniers jours</CardTitle>
        </CardHeader>
        <CardContent className="px-2 sm:px-6">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                stroke="hsl(var(--muted-foreground))"
                style={{ fontSize: '11px' }}
                tick={{ fontSize: 11 }}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                style={{ fontSize: '11px' }}
                tick={{ fontSize: 11 }}
                width={40}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="shifts" 
                stroke="hsl(var(--primary))" 
                strokeWidth={3}
                name="Shifts"
                dot={{ fill: 'hsl(var(--primary))' }}
              />
              <Line 
                type="monotone" 
                dataKey="incidents" 
                stroke="hsl(var(--danger))" 
                strokeWidth={3}
                name="Incidents"
                dot={{ fill: 'hsl(var(--danger))' }}
              />
              <Line 
                type="monotone" 
                dataKey="taux" 
                stroke="hsl(var(--success))" 
                strokeWidth={3}
                name="Taux (%)"
                dot={{ fill: 'hsl(var(--success))' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Graphique par site */}
      <Card className="glass-effect border-primary/20">
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg md:text-xl font-display">Shifts par site</CardTitle>
        </CardHeader>
        <CardContent className="px-2 sm:px-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={siteStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))"
                style={{ fontSize: '10px' }}
                angle={-20}
                textAnchor="end"
                height={70}
                tick={{ fontSize: 10 }}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                style={{ fontSize: '11px' }}
                tick={{ fontSize: 11 }}
                width={40}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="shifts" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} name="Shifts" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Graphique statut (Pie) */}
      <Card className="glass-effect border-primary/20">
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg md:text-xl font-display">Répartition des statuts</CardTitle>
        </CardHeader>
        <CardContent className="px-2 sm:px-6">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={90}
                fill="hsl(var(--primary))"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
});

DashboardCharts.displayName = 'DashboardCharts';