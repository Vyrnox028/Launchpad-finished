import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CATEGORY_MAP } from '../data/categories';
import { resolveIndiaCity } from '../data/indiaCities';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { IndiaCity, OpportunityMatch } from '../types/launchpad';

interface MapViewProps {
  matches: OpportunityMatch[];
  selectedCity: string;
  customCities?: IndiaCity[];
  onSelectOpportunity: (id: string) => void;
}

export const MapView: React.FC<MapViewProps> = ({
  matches,
  selectedCity,
  customCities = [],
  onSelectOpportunity,
}) => {
  const { themeDef, settings } = useSettings();
  const { play } = useSound();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Apply theme-specific filter onto map tile pane
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const tilePane = container.querySelector('.leaflet-tile-pane') as HTMLElement | null;
    if (tilePane) {
      tilePane.style.filter = themeDef.mapTileFilter;
      tilePane.style.transition = 'filter 0.35s ease';
    }
  }, [themeDef]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const cityCounts = new Map<string, number>();
    matches.forEach((m) => {
      cityCounts.set(m.opportunity.city, (cityCounts.get(m.opportunity.city) || 0) + 1);
    });

    const accent = settings.appearance.accentColor || themeDef.defaultAccent;

    matches.forEach((m, index) => {
      const { opportunity, score } = m;
      const cat = CATEGORY_MAP[opportunity.category];
      const offsetLat = ((index % 5) - 2) * 0.008;
      const offsetLng = (((index * 3) % 5) - 2) * 0.008;

      const iconHtml = `
        <div style="
          width: 34px;
          height: 34px;
          border-radius: 50% 50% 50% 4px;
          transform: rotate(-45deg);
          background: linear-gradient(135deg, ${cat.gradientFrom}, ${cat.gradientTo});
          border: 2px solid #ffffff;
          box-shadow: 0 4px 12px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <span style="transform: rotate(45deg); color: white; font-size: 10px; font-weight: 700; font-family: monospace;">
            ${score}
          </span>
        </div>
      `;

      const markerIcon = L.divIcon({
        html: iconHtml,
        className: 'launchpad-map-pin',
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([opportunity.lat + offsetLat, opportunity.lng + offsetLng], {
        icon: markerIcon,
      });

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '210px';
      popupEl.style.fontFamily = 'Plus Jakarta Sans, sans-serif';

      const meta = document.createElement('div');
      meta.style.fontSize = '11px';
      meta.style.fontWeight = '600';
      meta.style.color = accent;
      meta.textContent = `${opportunity.category} · ${score}% match · ${cityCounts.get(opportunity.city) || 1} in ${opportunity.city}`;

      const titleEl = document.createElement('div');
      titleEl.style.fontSize = '14px';
      titleEl.style.fontWeight = '700';
      titleEl.style.color = '#070B14';
      titleEl.style.marginTop = '4px';
      titleEl.textContent = opportunity.title;

      const venueEl = document.createElement('div');
      venueEl.style.fontSize = '12px';
      venueEl.style.color = '#475569';
      venueEl.style.marginTop = '4px';
      venueEl.textContent = `${opportunity.venue} · ${opportunity.priceLabel}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'View Opportunity';
      btn.style.marginTop = '10px';
      btn.style.width = '100%';
      btn.style.padding = '8px 12px';
      btn.style.borderRadius = '10px';
      btn.style.border = 'none';
      btn.style.cursor = 'pointer';
      btn.style.color = '#ffffff';
      btn.style.fontSize = '12px';
      btn.style.fontWeight = '600';
      btn.style.background = `linear-gradient(120deg, ${accent}, ${themeDef.accentSecondary})`;
      btn.onclick = () => {
        play('cardOpen');
        onSelectOpportunity(opportunity.id);
      };

      popupEl.appendChild(meta);
      popupEl.appendChild(titleEl);
      popupEl.appendChild(venueEl);
      popupEl.appendChild(btn);

      marker.bindPopup(popupEl);
      marker.on('click', () => play('tap'));
      marker.addTo(group);
    });

    if (selectedCity !== 'All' && selectedCity.toLowerCase() !== 'online') {
      const cityObj = resolveIndiaCity(selectedCity, customCities);
      if (cityObj) {
        map.flyTo([cityObj.lat, cityObj.lng], 11, { duration: 0.7 });
      }
    } else if (matches.length > 0) {
      map.flyTo([20.5937, 78.9629], 4, { duration: 0.7 });
    }
  }, [matches, selectedCity, customCities, onSelectOpportunity, settings.appearance.accentColor, themeDef, play]);

  return (
    <div className="glass-surface overflow-hidden rounded-3xl border border-slate-200/90 bg-white/80 shadow-lg dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 px-4 py-3 text-xs dark:border-slate-800/90">
        <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
          Showing <span className="font-mono-tabular font-bold">{matches.length}</span> mapped opportunities
          <span className="ml-2 opacity-60">({themeDef.name} map)</span>
        </span>
        <span className="text-slate-900/65 dark:text-[#94A3B8]">
          Tap any category pin for match score and details
        </span>
      </div>
      <div ref={containerRef} className="h-[460px] sm:h-[540px] w-full z-10" />
    </div>
  );
};
